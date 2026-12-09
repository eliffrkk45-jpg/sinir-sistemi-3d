/* ============ Sunum: slaytlar, simülasyon kancaları, arayüz ============ */
const $ = id => document.getElementById(id);
const canvas = $('gl');
let R;
try { R = new Renderer(canvas); } catch (e) { $('nogl').hidden = false; throw e; }
R.loadTexture('cortex.jpg');
const PARTS = buildBrainParts();
const BR = buildBrainScene(PARTS), NU = buildNeuronScene(), BO = buildBodyScene(PARTS), NET = buildNetScene(), RACE = buildRaceScene();
const SC = { brain: BR, neuron: NU, body: BO, net: NET, race: RACE };
const BG = [[0.13, 0.38, 0.86], [0.05, 0.17, 0.52], [0.02, 0.06, 0.24]];
BO.ptk = 2.6; for (const k in SC) { SC[k].S.points.push(SC[k].TR = new Points(360)); SC[k].TR.noDepth = true; }
const cam = new Camera();
const app = { i: 0, sc: BR, key: 'brain', labels: false, spin: true, slide: null, tr: [], sel: {}, t: 0 };

/* ---------- yardımcılar: koordinatlar ve izleyici sinyaller ---------- */
const bsurf = (d, off = 0.35) => { d = v3.norm(d); return v3.add(cerebrumBase(d), v3.mul(d, off)); };
const bw = p => [p[0] * 0.95, 167 + p[1] * 0.95, 0.6 + p[2] * 0.95];
const zc = y => y > 140 ? lerp(-2, -4.2, smooth(154, 140, y)) : y > 124 ? lerp(-4.2, -5.6, smooth(140, 124, y)) : lerp(-5.6, -4.4, smooth(124, 97, y));
const ARM = s => [[s * 31.5, 80, 8], [s * 30.5, 92, 6], [s * 28, 108, 2], [s * 24, 127, 0], [s * 16.5, 142, 0], [s * 8, 141.5, -2.5], [s * 0.7, 140, zc(140)]];
const LEG = s => [[s * 9.6, 6, 1], [s * 9.6, 28, 0.5], [s * 10, 48, 3.5], [s * 10, 69, 2], [s * 8, 90, 0], [s * 4, 95, -3], [s * 0.7, 98, zc(98)]];
const CORD = (y0, y1, n = 6) => [...Array(n)].map((_, i) => { const y = lerp(y0, y1, i / (n - 1)); return [0.3, y, zc(y)]; });
const UP_BRAIN = side => [bw([0.3, -10.6, -1.2]), bw([0.4, -9, -0.6]), bw([-0.4 * side, -7.5, -0.2]), bw([-0.8 * side, -3.5, 0.4]), bw([-1.35 * side, -0.3, 0.1]), bw([-2.4 * side, 2.4, -0.3]), bw(bsurf([-0.5 * side, 0.85, -0.05]))];
const rev = a => a.slice().reverse();
function trace(S, pts, o = {}) {
  const f = Array.isArray(pts) ? spline(pts) : pts;
  const t = Object.assign({ S, f, u: 0, dur: 2.5, col: [1, 0.85, 0.35], size: 1, trail: 10, stop: null, onEnd: null, burst: 0, dead: false }, o);
  app.tr.push(t); return t;
}
function burst(S, p, col, size = 6, life = 1.2) { app.tr.push({ S, f: () => p, u: 0, dur: life, col, size, trail: 0, kind: 'burst' }); }
function stepTracers(dt) {
  const S = app.sc.S, P = app.sc.TR, K = app.sc.ptk || 1; let pi = 0;
  for (let k = app.tr.length - 1; k >= 0; k--) {
    const t = app.tr[k];
    if (t.S !== S) { app.tr.splice(k, 1); continue; }
    t.u += dt / t.dur * (app.slow ? 0.4 : 1);
    if (t.kind === 'burst') {
      const a = Math.max(0, 1 - t.u), p = t.f();
      if (pi < P.n) P.set(pi++, p, K * t.size * (0.6 + t.u * 0.9), [t.col[0], t.col[1], t.col[2], 0.75 * a]);
      if (pi < P.n) P.set(pi++, p, K * t.size * 0.35, [1, 1, 1, 0.8 * a]);
      if (t.u >= 1) app.tr.splice(k, 1); continue;
    }
    const u = Math.min(1, t.u), head = t.f(u);
    if (t.stop && t.stop(head, u)) { burst(S, head, [1, 0.2, 0.15], 5, 1.4); burst(S, head, [1, 0.5, 0.2], 2.5, 0.8); app.tr.splice(k, 1); t.onStop && t.onStop(head); continue; }
    for (let q = 0; q < t.trail && pi < P.n; q++) {
      const uu = Math.max(0, u - q * 0.012), a = q ? (1 - q / t.trail) * 0.6 : 1;
      P.set(pi++, t.f(uu), K * t.size * (q ? 0.75 - 0.4 * q / t.trail : 1.25), [t.col[0], t.col[1], t.col[2], a]);
    }
    if (t.u >= 1) { app.tr.splice(k, 1); t.onEnd && t.onEnd(head); }
  }
  for (; pi < P.n; pi++) P.hide(pi);
}
const resetBrainPose = () => BR.S.root.walk(n => { if (n !== BR.S.root && n.geo) { if (!['skull', 'dura', 'arachnoid', 'bosSub'].includes(n.name)) n.pos = [0, 0, 0]; } });

/* ---------- kamera hazır ayarları ---------- */
const CAM = {
  brain: { target: [0, -3, -1.5], dist: 36, yaw: 0.75, pitch: 0.28 },
  brainAll: { target: [0, -6.5, -2.2], dist: 50, yaw: 0.9, pitch: 0.18 },
  sag: { target: [0, -2.5, -1], dist: 33, yaw: 1.5, pitch: 0.12 },
  lat: { target: [0, -1.5, -0.5], dist: 33, yaw: 1.35, pitch: 0.22 },
  neuron: { target: [1.5, 0.5, 0], dist: 52, yaw: 0.26, pitch: 0.16 },
  cord: { target: [0.2, 0, 0], dist: 17, yaw: 0.5, pitch: 0.35 },
  body: { target: [0, 106, 0], dist: 250, yaw: 0.3, pitch: 0.08 },
  upper: { target: [0, 132, 0], dist: 150, yaw: 0.22, pitch: 0.08 },
  chest: { target: [0, 140, 0], dist: 135, yaw: 0.45, pitch: 0.08 },
};
const brainCfg = o => BR.set(Object.assign({ cut: 0, xray: 0, lobes: 0, color: 0, mening: 0, flow: 0 }, o));

/* ---------- slaytlar ---------- */
const btn = (label, act, on) => ({ label, act, on });
const SLIDES = [
  {
    title: 'İnsanda Sinir Sistemi', cover: true, sc: 'brain', cam: { target: [0, -2, -1], dist: 40, yaw: 0.5, pitch: 0.22 }, spin: 0.12,
    enter() { brainCfg({}); BR.focus([]); this.k = 0; },
    frame(dt) {
      this.k += dt; if (this.k > 0.35) {
        this.k = 0; const a = v3.norm([Math.random() - .5, Math.random() * 0.8, Math.random() - .5]), b = v3.norm(v3.add(a, [(Math.random() - .5) * 1.2, (Math.random() - .3) * 0.8, (Math.random() - .5) * 1.2]));
        const pa = bsurf(a, 0.3), pb = bsurf(b, 0.3), m = v3.mul(v3.add(bsurf(v3.add(a, b), 0.3), [0, 0, 0]), 1.15);
        trace(BR.S, [pa, m, pb], { dur: 1.1, size: 0.7, col: Math.random() < 0.5 ? [1, 0.85, 0.35] : [0.5, 0.9, 1], trail: 12 });
      }
    },
    ctrls: [btn('Başlayalım', () => go(1))],
    stk: [['neuron', 74, 18, 120, -10], ['bolt', 88, 62, 90, 12], ['star', 63, 76, 70, -6], ['brain', 8, 70, 110, 8]],
  },
  {
    title: 'Bir ağ düşünün', sc: 'net', cam: NET.cam, spin: 0.05,
    enter() { NET.st.auto = true; NET.st.speed = 1; },
    click(sx, sy) { let best = -1, bd = 46; NET.nodes.forEach((n, i) => { const q = cam.project(n.p, canvas.clientWidth, canvas.clientHeight); const d = Math.hypot(q.x - sx, q.y - sy); if (d < bd) { bd = d; best = i; } }); if (best >= 0) { NET.nodes[best].last = -9; NET.fire(best); return true; } },
    ctrls: [btn('Sinyal gönder', () => { const i = Math.floor(Math.random() * NET.nodes.length); NET.nodes[i].last = -9; NET.fire(i); }), btn('Kendiliğinden', () => NET.st.auto = !NET.st.auto, () => NET.st.auto), btn('Yavaş', () => NET.st.speed = NET.st.speed < 1 ? 1 : 0.35, () => NET.st.speed < 1)],
    stk: [['ques', 84, 16, 100, 8], ['bulb', 7, 72, 90, -10], ['neuron', 90, 70, 80, 14]], hint: 'Bir hücreye dokunun',
  },
  {
    title: 'Sinir sisteminin bölümleri', sc: 'body', cam: CAM.body, spin: 0.15,
    enter() { BO.setAns('para'); this.sel = 'all'; BO.focus([]); },
    ctrls: [['Tümü', 'all', []], ['Merkezi', 'mss', ['brain', 'cord']], ['Çevresel', 'css', ['spinalN', 'cranial', 'symp', 'para']], ['Somatik', 'som', ['spinalN', 'cranial']], ['Otonom', 'oto', ['symp', 'para', 'heart', 'lungs', 'stomach', 'bladder', 'eye']]].map(([l, k, ids]) => btn(l, function () { SLIDES[2].sel = k; BO.focus(ids); }, () => SLIDES[2].sel === k)),
    stk: [['spine', 8, 66, 90, -8], ['brain', 86, 18, 96, 10]],
    pins: ['brain', 'cord', 'spinalN', 'cranial'],
  },
  {
    title: 'Üç tür nöron', sc: 'neuron', cam: CAM.neuron,
    enter() { NU.st.block = null; NU.setMode(3); NU.focus([]); this.sel = null; },
    ctrls: [...[['Duyu nöronu', 'sensory'], ['Ara nöron', 'inter'], ['Motor nöron', 'motor']].map(([l, k]) => btn(l, () => { const s = SLIDES[3]; s.sel = s.sel === k ? null : k; NU.focus(s.sel ? [s.sel] : []); }, () => SLIDES[3].sel === k)), btn('Uyar', () => NU.play())],
    stk: [['neuron', 86, 16, 100, 8], ['bolt', 6, 70, 80, -12]], pins: ['sensory', 'inter', 'motor', 'receptor', 'muscle'],
  },
  {
    title: 'Hangisi daha hızlı?', sc: 'race', cam: RACE.cam,
    enter() { RACE.st.run = false; RACE.st.doneA = RACE.st.doneB = -1; RACE.st.speed = 1; },
    ctrls: [btn('Yarışı başlat', () => RACE.play()), btn('Yavaş çekim', () => RACE.st.speed = RACE.st.speed < 1 ? 1 : 0.35, () => RACE.st.speed < 1)],
    marks: [
      { at: () => [RACE.x1 + 3.6, RACE.yA, 0], html: stickerSVG('trophy'), show: () => RACE.st.doneA >= 0 },
      { at: () => [RACE.x1 + 3.6, RACE.yB, 0], html: '<b class="place">2</b>', show: () => RACE.st.doneB >= 0 },
    ],
    stk: [['stopwatch', 85, 15, 96, 10], ['run', 7, 70, 90, -6]], pins: ['myelin', 'ranvier', 'bare'],
  },
  {
    title: 'Bir nöron çalışmazsa?', sc: 'neuron', cam: CAM.neuron,
    enter() { NU.setMode(3); NU.focus([]); NU.st.block = null; },
    leave() { NU.st.block = null; },
    ctrls: [...[['Sağlam', null], ['Anestezi', 'sens'], ['Felç', 'inter'], ['Botoks', 'motor']].map(([l, k]) => btn(l, () => { NU.st.block = k; NU.reset(); }, () => NU.st.block === k)), btn('Uyar', () => NU.play())],
    stk: [['ques', 86, 16, 96, 8], ['cross', 7, 72, 70, -10]], pins: ['sensory', 'inter', 'motor'],
  },
  {
    title: 'Refleks yayı', sc: 'neuron', cam: { target: [1.5, 0.5, 0], dist: 54, yaw: 0.32, pitch: 0.18 },
    enter() { NU.st.block = null; NU.setMode(3); NU.focus([]); NU.st.speed = 1; },
    leave() { NU.st.speed = 1; },
    ctrls: [btn('Dokun', () => NU.play()), btn('Yavaş çekim', () => NU.st.speed = NU.st.speed < 1 ? 1 : 0.35, () => NU.st.speed < 1)],
    stk: [['hand', 86, 16, 96, 10], ['pow', 6, 70, 80, -8]], pins: ['receptor', 'sensory', 'inter', 'motor', 'muscle', 'cord'],
  },
  {
    title: 'Diz kapağı refleksi', sc: 'neuron', cam: { target: [0, 2, 0], dist: 48, yaw: -0.22, pitch: 0.2 },
    enter() { NU.st.block = null; NU.setMode(2); NU.focus([]); NU.st.speed = 1; },
    leave() { NU.setMode(3); NU.st.speed = 1; },
    ctrls: [btn('Çekiçle vur', () => NU.play()), btn('Yavaş çekim', () => NU.st.speed = NU.st.speed < 1 ? 1 : 0.35, () => NU.st.speed < 1)],
    stk: [['star', 86, 16, 80, 12], ['bolt', 7, 70, 80, -10]], pins: ['sensory', 'motor', 'muscle'],
  },
  {
    title: 'Merkezi sinir sistemi', sc: 'brain', cam: CAM.brainAll, spin: 0.12,
    enter() { brainCfg({}); BR.focus([]); this.sel = null; },
    ctrls: [...[['Beyin', ['brain']], ['Omurilik', ['spinal']]].map(([l, ids]) => btn(l, () => { const s = SLIDES[8]; s.sel = s.sel === l ? null : l; BR.focus(s.sel ? ids : []); }, () => SLIDES[8].sel === l)), btn('Renkli', () => brainCfg({ color: !BR.st.color }), () => BR.st.color)],
    stk: [['brain', 86, 16, 100, 8], ['spine', 6, 68, 90, -6]], pins: ['spinal', 'cerebellum', 'medulla', 'pons'],
  },
  {
    title: 'Beyin zarları', sc: 'brain', cam: { target: [0, -1, -1], dist: 40, yaw: 0.95, pitch: 0.3 }, spin: 0.06,
    enter() { brainCfg({ mening: 1 }); BR.focus([]); this.open = 1; },
    frame() { BR.st.peelT = this.open; },
    ctrls: [btn('Katmanları aç', () => SLIDES[9].open = 1, () => SLIDES[9].open === 1), btn('Kapat', () => SLIDES[9].open = 0, () => SLIDES[9].open === 0), ...[['Sert zar', 'dura'], ['Örümceksi zar', 'arachnoid'], ['İnce zar', 'pia']].map(([l, id]) => btn(l, () => { const s = SLIDES[9]; s.sel = s.sel === id ? null : id; BR.focus(s.sel ? [id] : []); }, () => SLIDES[9].sel === id))],
    stk: [['shield', 86, 16, 96, 8], ['drop', 7, 72, 80, -8]],
  },
  {
    title: 'Beyin omurilik sıvısı', sc: 'brain', cam: { target: [0, -3, -2], dist: 38, yaw: 1.42, pitch: 0.1 },
    enter() { brainCfg({ mening: 1, cut: 1, flow: 1 }); BR.focus([]); Object.assign(this, { bos: true, hx: 0, hv: 0, r: 0, rv: 0, fl: 0 }); },
    leave() { resetBrainPose(); BR.N.cerebrum.mat.emis = [0, 0, 0]; },
    frame(dt) {
      BR.st.peelT = 0.35;
      const sub = 6, h = dt / sub;
      for (let i = 0; i < sub; i++) {
        const ha = -55 * this.hx - 10 * this.hv; this.hv += ha * h; this.hx += this.hv * h;
        const k = this.bos ? 70 : 6, c = this.bos ? 13 : 0.8, ra = -ha - k * this.r - c * this.rv; this.rv += ra * h; this.r += this.rv * h;
        const lim = this.bos ? 0.9 : 0.42; if (Math.abs(this.r) > lim) { const sp = Math.abs(this.rv); this.r = Math.sign(this.r) * lim; this.rv = -this.rv * 0.35; if (!this.bos && sp > 1.2) { this.fl = 1; burst(BR.S, [0, -1, this.hx + this.r + Math.sign(this.r) * 9.6], [1, 0.25, 0.2], 9, 0.9); } }
      }
      this.fl = Math.max(0, this.fl - dt * 1.5);
      BR.S.root.walk(n => { if (!n.geo || n === BR.S.root) return; if (['skull', 'dura', 'arachnoid', 'bosSub'].includes(n.name)) n.pos = [n.pos[0], n.pos[1], n.pos[2] + this.hx]; else n.pos = [0, 0, this.hx + this.r]; });
      BR.N.cerebrum.mat.emis = [0.75 * this.fl, 0.02 * this.fl, 0.02 * this.fl];
      BR.N.bosSub.tg.alpha = this.bos ? 0.2 : 0; BR.N.flow.visible = this.bos;
    },
    ctrls: [btn('Darbe!', () => { const s = SLIDES[10]; s.hv -= 34; }), btn('BOS var', () => SLIDES[10].bos = true, () => SLIDES[10].bos), btn('BOS yok', () => SLIDES[10].bos = false, () => !SLIDES[10].bos)],
    stk: [['drop', 86, 16, 100, 8], ['pow', 7, 70, 84, -10]], pins: ['bos'],
  },
  {
    title: 'Ön beyin', sc: 'brain', cam: CAM.sag,
    enter() { brainCfg({ cut: 1 }); BR.focus([]); this.sel = null; },
    ctrls: [...[['Uç beyin', ['cerebrum', 'corpus']], ['Ara beyin', ['thalamus', 'hypothalamus']], ['Nasırlı cisim', ['corpus']]].map(([l, ids]) => btn(l, () => { const s = SLIDES[11]; s.sel = s.sel === l ? null : l; BR.focus(s.sel ? ids : []); }, () => SLIDES[11].sel === l)), btn('Kesit', () => brainCfg({ cut: !BR.st.cut }), () => BR.st.cut), btn('Renkli', () => brainCfg({ cut: BR.st.cut, color: !BR.st.color }), () => BR.st.color)],
    stk: [['brain', 86, 16, 96, 8], ['bulb', 6, 70, 84, -8]], pins: ['corpus', 'thalamus', 'hypothalamus'],
  },
  {
    title: 'Beyin lobları', sc: 'brain', cam: CAM.lat, spin: 0.05,
    enter() { brainCfg({ lobes: 1 }); BR.focus([]); this.sel = null; },
    ctrls: [...[['Ön', 'frontal'], ['Parietal', 'parietal'], ['Temporal', 'temporal'], ['Oksipital', 'occipital']].map(([l, k]) => btn(l, () => { const s = SLIDES[12]; s.sel = s.sel === k ? null : k; BR.focus(s.sel ? [k] : []); }, () => SLIDES[12].sel === k))],
    stk: [['eye', 86, 18, 90, 8], ['ear', 6, 70, 80, -8], ['hand', 90, 66, 76, 14]], pins: ['frontal', 'parietal', 'temporal', 'occipital'],
  },
  {
    title: 'Talamus: duyular nereye gider?', sc: 'brain', cam: { target: [0, -2, 0], dist: 40, yaw: 1.0, pitch: 0.28 },
    enter() { brainCfg({ xray: 1, lobes: 1 }); BR.focus([]); this.fl = 0; this.lobe = 0; },
    leave() { BR.N.cerebrum.mat.hiReg = 0; BR.N.thalamus.mat.emis = [0, 0, 0]; },
    frame(dt) {
      this.fl = Math.max(0, this.fl - dt * 1.2); BR.N.thalamus.mat.emis = [0.55 * this.fl, 0.35 * this.fl, 0.9 * this.fl];
      BR.N.thalamus.tg.hi = 0; BR.N.cerebrum.mat.hiReg = this.lobe;
    },
    sense(kind) {
      const s = this, th = [1.35, -0.3, 0.1], col = { eye: [1, 0.9, 0.4], ear: [0.5, 0.9, 1], skin: [1, 0.55, 0.75], nose: [0.5, 1, 0.6] }[kind];
      const routes = {
        eye: { from: [[2.2, -2.2, 12], [1.8, -2.6, 8.5], [1.2, -2.2, 4]], lobe: 4, to: [[2.3, 0, -3.5], bsurf([0.4, 0.15, -0.95])] },
        ear: { from: [[10, -3.5, 0.6], [6.5, -3.2, 0.4], [3.5, -2.4, 0.2]], lobe: 3, to: [[4, -1.2, 0.2], bsurf([0.97, -0.3, 0.05])] },
        skin: { from: [[0.4, -22, -3.5], [0.3, -16, -3], [0.3, -11, -2.3], [0.6, -6, -0.7], [1, -3, 0]], lobe: 2, to: [[2, 2.2, -0.5], bsurf([0.5, 0.86, -0.12])] },
      };
      if (kind === 'nose') {
        trace(BR.S, [[0.6, -3.5, 12.5], [0.7, -3.4, 9.5], [0.8, -3, 7], [1, -2.4, 5]], { dur: 1.6, col, size: 1.1, onEnd: p => { s.lobe = 1; burst(BR.S, p, col, 6); } });
        s.lobe = 0; return;
      }
      const r = routes[kind]; s.lobe = 0;
      trace(BR.S, [...r.from, th], { dur: 1.7, col, size: 1.1, onEnd: () => { s.fl = 1; burst(BR.S, th, [0.75, 0.55, 1], 5); trace(BR.S, [th, ...r.to], { dur: 1.1, col, size: 1.1, onEnd: p => { s.lobe = r.lobe; burst(BR.S, p, col, 7); } }); } });
    },
    ctrls: [['Göz', 'eye'], ['Kulak', 'ear'], ['Dokunma', 'skin'], ['Koku', 'nose']].map(([l, k]) => btn(l, () => SLIDES[13].sense(k))),
    stk: [['eye', 86, 14, 84, 8], ['ear', 92, 46, 70, -6], ['hand', 6, 72, 80, -10]], pins: ['thalamus'],
  },
  {
    title: 'Hipotalamus: iç termostat', sc: 'brain', cam: { target: [0, -3, -0.5], dist: 40, yaw: 1.45, pitch: 0.12 }, panel: SimThermo,
    enter() { brainCfg({ cut: 1 }); BR.focus(['hypothalamus']); SimThermo.reset(); },
    leave() { BR.N.hypothalamus.mat.emis = [0, 0, 0]; },
    frame() { const s = SimThermo.st; BR.N.hypothalamus.mat.emis = s.on ? [0.7 * s.sweat + 0.05, 0.08, 0.8 * s.shiver + 0.05] : [0, 0, 0]; BR.N.hypothalamus.tg.dim = s.on ? 1 : 0.35; },
    ctrls: [{ kind: 'range', label: 'Ortam', min: -5, max: 45, step: 1, get: () => SimThermo.st.Ta, set: v => SimThermo.st.Ta = v }, btn('Hipotalamus çalışıyor', () => SimThermo.st.on = !SimThermo.st.on, () => SimThermo.st.on)],
    stk: [['thermo', 6, 70, 84, -8], ['sun', 46, 14, 80, 8]], pins: ['hypothalamus', 'thalamus'],
  },
  {
    title: 'Orta beyin: göz bebeği', sc: 'brain', cam: { target: [0, -3.5, -1], dist: 42, yaw: 1.45, pitch: 0.1 }, panel: SimPupil,
    enter() { brainCfg({ cut: 1 }); BR.focus(['midbrain']); SimPupil.reset(); },
    leave() { BR.N.midbrain.mat.emis = [0, 0, 0]; },
    frame() { const o = SimPupil.st.on; BR.N.midbrain.mat.emis = [0.8 * o, 0.6 * o, 0.15 * o]; },
    ctrls: [{ kind: 'range', label: 'Işık', min: 0, max: 1, step: 0.01, get: () => SimPupil.st.L, set: v => SimPupil.st.L = v }, btn('Fener', () => SimPupil.st.flash = 0.9)],
    stk: [['flash', 6, 70, 84, -8], ['eye', 46, 14, 74, 6]], pins: ['midbrain'],
  },
  {
    title: 'Orta beyin: ses nereden geldi?', sc: 'brain', cam: { target: [0, -3.5, -1], dist: 42, yaw: 1.45, pitch: 0.1 }, panel: SimSound, panelClick: true,
    enter() { brainCfg({ cut: 1 }); BR.focus(['midbrain']); SimSound.reset(); },
    leave() { BR.N.midbrain.mat.emis = [0, 0, 0]; },
    frame() { const s = SimSound.st, o = Math.max(s.flL, s.flR); BR.N.midbrain.mat.emis = [0.8 * o, 0.6 * o, 0.15 * o]; },
    ctrls: [btn('Rastgele ses', () => SimSound.random())],
    stk: [['speaker', 6, 70, 84, -8], ['ear', 46, 14, 74, 6]], pins: ['midbrain'], hint: 'Panelde bir yere dokunun',
  },
  {
    title: 'Beyincik ve denge', sc: 'brain', cam: { target: [0, -4.5, -3.5], dist: 50, yaw: 0.85, pitch: 0.14 }, panel: SimBalance,
    enter() { brainCfg({}); BR.focus(['cerebellum']); SimBalance.reset(); Object.assign(SimBalance.st, { eyes: true, cb: true }); },
    leave() { BR.N.cerebellum.mat.emis = [0, 0, 0]; },
    frame() { const s = SimBalance.st, o = s.cb ? clamp(Math.abs(s.u) / 12, 0, 1) : 0; BR.N.cerebellum.mat.emis = [0.7 * o, 0.45 * o, 0.1 * o]; BR.N.cerebellum.tg.dim = s.cb ? 1 : 0.35; },
    ctrls: [btn('Gözler açık', () => SimBalance.st.eyes = !SimBalance.st.eyes, () => SimBalance.st.eyes), btn('Beyincik çalışıyor', () => { SimBalance.st.cb = !SimBalance.st.cb; }, () => SimBalance.st.cb), btn('İt!', () => SimBalance.push())],
    stk: [['star', 6, 72, 76, -8], ['run', 46, 14, 74, 8]], pins: ['cerebellum'],
  },
  {
    title: 'Pons ve omurilik soğanı: solunum', sc: 'body', cam: CAM.chest, panel: SimBreath,
    enter() { BO.setAns('para'); BO.focus(['lungs', 'heart', 'brain']); SimBreath.reset(); this.mg = 0; SimBreath.onBreath = () => { this.mg = 1; }; SimBreath.onForce = () => { this.mg = 1.6; burst(BO.S, bw([0, -9.5, -0.6]), [1, 0.4, 0.3], 9, 1.4); }; this.med = BO.N.brain.children.filter(n => ['medulla', 'pons'].includes(n.name)); },
    leave() { for (const n of this.med) n.mat.emis = [0, 0, 0]; SimBreath.onBreath = SimBreath.onForce = null; },
    frame(dt) {
      const V = SimBreath.st.V, s = 0.86 + 0.3 * V; BO.N.lungL.scl = BO.N.lungR.scl = [s, s * (1 + 0.04 * V), s];
      this.mg = Math.max(0, this.mg - dt * 1.5); for (const n of this.med) n.mat.emis = [0.9 * this.mg, 0.6 * this.mg, 0.2 * this.mg];
    },
    ctrls: [btn('Nefesini tut', () => SimBreath.st.hold = !SimBreath.st.hold, () => SimBreath.st.hold), btn('Koş', () => SimBreath.st.run = !SimBreath.st.run, () => SimBreath.st.run)],
    stk: [['lungs', 6, 70, 84, -8], ['run', 46, 14, 70, 8]],
  },
  {
    title: 'Çapraz kontrol', sc: 'body', cam: CAM.upper,
    enter() { BO.setAns('para'); BO.focus(['brain', 'cord', 'spinalN']); this.g = [0, 0]; },
    frame(dt) {
      this.g = this.g.map(v => Math.max(0, v - dt * 0.6));
      const P = BO.TR; let pi = P.n - 2;
      for (const [i, sx] of [[0, 1], [1, -1]]) { const o = this.g[i]; if (o > 0.01) P.set(pi + i, bw([sx * 3.4, 2.2, -0.4]), 34 * (0.8 + 0.2 * Math.sin(app.t * 8)), [1, 0.85, 0.3, 0.55 * o]); else P.hide(pi + i); }
    },
    side(s) {
      const sl = SLIDES[19];
      burst(BO.S, ARM(s)[0], [0.5, 0.9, 1], 6);
      trace(BO.S, [...ARM(s), ...CORD(140, 156, 4), ...UP_BRAIN(s)], { dur: 3.4, col: [0.5, 0.9, 1], size: 2.4, trail: 14, onEnd: p => { sl.g[s > 0 ? 1 : 0] = 1; burst(BO.S, p, [1, 0.85, 0.3], 14); } });
    },
    ctrls: [btn('Sol eli uyar', () => SLIDES[19].side(1)), btn('Sağ eli uyar', () => SLIDES[19].side(-1))],
    stk: [['hand', 6, 70, 84, -10], ['brain', 86, 16, 90, 10]], pins: ['brain', 'cord'],
  },
  {
    title: 'Omuriliğin içi', sc: 'neuron', cam: { target: [0.5, 0.3, 0], dist: 30, yaw: 0.5, pitch: 0.38 },
    enter() { NU.st.block = null; NU.setMode(3); NU.focus([]); NU.st.speed = 0.6; this.sel = null; },
    leave() { NU.st.speed = 1; },
    ctrls: [btn('Uyar', () => NU.play()), ...[['Gri madde', 'cord.gray'], ['Ak madde', 'cord.white']].map(([l, k]) => btn(l, () => { const s = SLIDES[20]; s.sel = s.sel === k ? null : k; NU.focus(s.sel ? [k] : []); }, () => SLIDES[20].sel === k))],
    stk: [['spine', 6, 70, 84, -8], ['bolt', 86, 16, 76, 10]], pins: ['cord', 'inter'],
  },
  {
    title: 'Omurilik hasar görürse', sc: 'body', cam: CAM.body,
    enter() { BO.setAns('para'); BO.focus([]); this.Y = 0; },
    leave() { BO.S.yOn = 0; },
    frame() {
      BO.S.yOn = this.Y ? 1 : 0; BO.S.yCut = this.Y;
      if (this.Y) { const d = BO.N.sig.d; for (let i = 0; i < BO.N.sig.n; i++) if (d[i * 8 + 1] < this.Y) d[i * 8 + 7] *= 0.12; const P = BO.TR; P.set(P.n - 1, [0, this.Y, zc(this.Y)], 18 + 2 * Math.sin(app.t * 6), [1, 0.2, 0.15, 0.9]); } else BO.TR.hide(BO.TR.n - 1);
    },
    ctrls: [...[['Sağlam', 0], ['Boyun', 148], ['Göğüs', 124], ['Bel', 102]].map(([l, y]) => btn(l, () => SLIDES[21].Y = y, () => SLIDES[21].Y === y)),
      btn('Ayağa dokun', () => { const Y = SLIDES[21].Y; burst(BO.S, LEG(1)[0], [0.5, 0.9, 1], 6); trace(BO.S, [...LEG(1), ...CORD(98, 156, 8), ...UP_BRAIN(1)], { dur: 4, col: [0.5, 0.9, 1], size: 2.6, trail: 14, stop: Y ? p => p[1] > Y : null, onEnd: p => burst(BO.S, p, [1, 0.85, 0.3], 14) }); }),
      btn('Ayağı oynat', () => { const Y = SLIDES[21].Y; trace(BO.S, [...rev(UP_BRAIN(1)), ...CORD(156, 98, 8), ...rev(LEG(-1))], { dur: 4, col: [1, 0.7, 0.3], size: 2.6, trail: 14, stop: Y ? p => p[1] < Y : null, onEnd: p => burst(BO.S, p, [1, 0.7, 0.3], 12) }); })],
    stk: [['cross', 86, 16, 70, 8], ['spine', 6, 70, 84, -8]], pins: ['cord', 'spinalN'],
  },
  {
    title: 'Somatik sinir sistemi', sc: 'body', cam: CAM.upper,
    enter() { BO.setAns('para'); BO.focus(['brain', 'cord', 'spinalN', 'cranial']); },
    ctrls: [btn('İstemli hareket', () => { trace(BO.S, [...rev(UP_BRAIN(-1)), ...CORD(156, 140, 4), ...rev(ARM(-1))], { dur: 3.2, col: [1, 0.7, 0.3], size: 2.4, trail: 14, onEnd: p => { burst(BO.S, p, [1, 0.7, 0.3], 14); burst(BO.S, p, [1, 1, 1], 5, 0.6); } }); }),
      btn('Dokunma', () => { burst(BO.S, ARM(-1)[0], [0.5, 0.9, 1], 6); trace(BO.S, [...ARM(-1), ...CORD(140, 156, 4), ...UP_BRAIN(-1)], { dur: 3.2, col: [0.5, 0.9, 1], size: 2.4, trail: 14, onEnd: p => burst(BO.S, p, [0.5, 0.9, 1], 14) }); })],
    stk: [['run', 6, 70, 90, -8], ['hand', 86, 16, 84, 10]], pins: ['spinalN', 'cranial'],
  },
  {
    title: 'Otonom sinir sistemi', sc: 'body', cam: { target: [0, 124, 0], dist: 175, yaw: 0.4, pitch: 0.08 }, panel: SimANS,
    enter() { BO.setAns('para'); BO.focus(['symp', 'para', 'heart', 'lungs', 'stomach', 'bladder', 'eye']); SimANS.read = () => BO.st; },
    ctrls: [btn('Tehlike!', () => BO.setAns('sym'), () => BO.st.ans === 'sym'), btn('Dinlenme', () => BO.setAns('para'), () => BO.st.ans === 'para')],
    stk: [['heart', 6, 70, 84, -8], ['moon', 46, 14, 66, 8]], pins: ['heart', 'lungs', 'stomach', 'eye'],
  },
  {
    title: 'Bul bakalım!', sc: 'brain', cam: CAM.sag, quiz: true,
    enter() { brainCfg({ cut: 1 }); BR.focus([]); this.score = 0; this.n = 0; this.next(); },
    leave() { $('chip').hidden = true; },
    Q: [['thalamus', 'Talamus'], ['hypothalamus', 'Hipotalamus'], ['cerebellum', 'Beyincik'], ['pons', 'Pons'], ['medulla', 'Omurilik soğanı'], ['midbrain', 'Orta beyin'], ['corpus', 'Nasırlı cisim'], ['spinal', 'Omurilik'], ['frontal', 'Ön lob'], ['occipital', 'Oksipital lob']],
    next() { let q; do q = this.Q[Math.floor(Math.random() * this.Q.length)]; while (this.q && q[0] === this.q[0]); this.q = q; this.lock = false; this.chip(''); },
    chip(st) { const c = $('chip'); c.hidden = false; c.className = st; c.innerHTML = `<span>Bul:</span><b>${this.q[1]}</b><i>${this.score} / ${this.n}</i>`; },
    pickHit(h) {
      if (this.lock || !h) return; const id = h.node.pick.id === 'cerebrum' ? ['', 'frontal', 'parietal', 'temporal', 'occipital'][h.region] : h.node.pick.id;
      const ok = id === this.q[0]; this.n++; if (ok) this.score++; this.lock = true; this.chip(ok ? 'ok' : 'no');
      const n = h.node; n.mat.hiCol = ok ? [0.3, 1, 0.5] : [1, 0.25, 0.25];
      if (n === BR.N.cerebrum) n.mat.hiReg = h.region; else n.tg.hi = 0.9;
      burst(BR.S, h.point, ok ? [0.3, 1, 0.5] : [1, 0.3, 0.25], 4);
      setTimeout(() => { n.mat.hiCol = [1, 0.82, 0.3]; BR.focus([]); if (app.slide === this) this.next(); }, 1300);
    },
    ctrls: [btn('Başka soru', () => SLIDES[24].next())],
    stk: [['trophy', 86, 16, 96, 8], ['ques', 6, 70, 90, -8]],
  },
];

/* ---------- slayt geçişi ---------- */
function go(i, instant) {
  i = clamp(i, 0, SLIDES.length - 1); const prev = app.slide, s = SLIDES[i];
  if (prev && prev.leave) prev.leave();
  app.i = i; app.slide = s; app.tr.length = 0;
  const changed = app.key !== s.sc; app.key = s.sc; app.sc = SC[s.sc]; cam.minD = app.sc.camMin; cam.maxD = app.sc.camMax;
  for (const k in SC) { SC[k].S.yOn = 0; }
  if (s.enter) s.enter();
  app.sc.S.root.walk(n => { if (n.mat && n.tg) for (const k in n.tg) { const v = n.tg[k]; n.mat[k] = Array.isArray(v) ? v.slice() : v; } });
  if (app.sc === BR) { BR.st.peel = BR.st.peelT; }
  const c = fitCam(s.cam || app.sc.cam);
  if (changed || instant) { cam.set(Object.assign({}, c, { dist: c.dist * 1.6, yaw: c.yaw - 0.5 }), true); }
  cam.set(c);
  document.body.classList.toggle('is-cover', !!s.cover);
  document.body.classList.toggle('has-panel', !!s.panel);
  $('title').textContent = s.title; $('num').textContent = i + 1; $('cnt').textContent = `${i + 1} / ${SLIDES.length}`;
  $('prog').firstElementChild.style.width = ((i + 1) / SLIDES.length * 100) + '%';
  $('prev').disabled = i === 0; $('next').disabled = i === SLIDES.length - 1;
  $('panel').hidden = !s.panel; $('chip').hidden = !s.quiz;
  $('hint').textContent = s.hint || ''; $('hint').classList.toggle('show', !!s.hint);
  buildCtrls(); buildStickers(); buildPins(); buildMarks();
  const st = $('stage'); st.classList.remove('enter'); void st.offsetWidth; st.classList.add('enter');
  try { history.replaceState(null, '', '#s' + (i + 1)); } catch (e) { }
  document.querySelectorAll('#grid button').forEach((b, k) => b.classList.toggle('cur', k === i));
}
const step = d => go(app.i + d);
function fitCam(c) { const f = clamp((innerHeight / innerWidth) * 0.8, 1, 2.3); return Object.assign({}, c, { dist: c.dist * f }); }

/* ---------- kontroller ---------- */
function buildCtrls() {
  const box = $('ctrls'); box.innerHTML = '';
  for (const c of app.slide.ctrls || []) {
    if (c.kind === 'range') {
      const l = document.createElement('label'); l.className = 'rng';
      l.innerHTML = `<span>${c.label}</span><input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.get()}">`;
      l.querySelector('input').addEventListener('input', e => c.set(+e.target.value)); box.appendChild(l); continue;
    }
    const b = document.createElement('button'); b.type = 'button'; b.textContent = c.label; b.className = 'cb' + (c.on ? ' tog' : '');
    b.addEventListener('click', () => { c.act(); refreshCtrls(); }); c.el = b; box.appendChild(b);
  }
  refreshCtrls();
}
function refreshCtrls() { for (const c of app.slide.ctrls || []) if (c.el && c.on) c.el.setAttribute('aria-pressed', !!c.on()); }

/* ---------- çıkartmalar (sürüklenebilir) ---------- */
function buildStickers() {
  const box = $('stk'); box.innerHTML = '';
  (app.slide.stk || []).forEach(([id, x, y, sz, rot], k) => {
    const d = document.createElement('div'); d.className = 'sticker'; d.innerHTML = stickerSVG(id);
    d.style.cssText = `left:${x}%;top:${y}%;--s:${sz}px;--r:${rot}deg;animation-delay:${0.15 + k * 0.12}s`;
    let drag = null;
    d.addEventListener('pointerdown', e => { d.setPointerCapture(e.pointerId); const r = d.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; d.classList.add('drag'); e.stopPropagation(); });
    d.addEventListener('pointermove', e => { if (!drag) return; const R2 = $('stage').getBoundingClientRect(); d.style.left = ((e.clientX - drag.dx - R2.left) / R2.width * 100) + '%'; d.style.top = ((e.clientY - drag.dy - R2.top) / R2.height * 100) + '%'; });
    const end = () => { drag = null; d.classList.remove('drag'); };
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
    box.appendChild(d);
  });
}

/* ---------- isim etiketleri ve işaretler ---------- */
let pinEls = [], markEls = [];
function buildPins() {
  const box = $('pins'); box.innerHTML = ''; pinEls = [];
  const ids = app.slide.pins || [];
  for (const p of app.sc.pins) if (ids.includes(p.id)) { const el = document.createElement('div'); el.className = 'pin'; el.innerHTML = `<i></i><span>${p.text}</span>`; box.appendChild(el); pinEls.push([p, el]); }
}
function buildMarks() {
  const box = $('marks'); box.innerHTML = ''; markEls = [];
  for (const m of app.slide.marks || []) { const el = document.createElement('div'); el.className = 'mark'; el.innerHTML = m.html; box.appendChild(el); markEls.push([m, el]); }
}
function updateOverlays() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  for (const [p, el] of pinEls) {
    let vis = app.labels;
    if (vis && p.when && !p.when()) vis = false;
    if (vis && p.kind === 'inside' && app.key === 'brain') vis = !!(BR.st.cut || BR.st.xray);
    if (vis && p.kind === 'surf') { const d = v3.sub(cam.eye, p.at); vis = v3.dot(d, p.n) > 0.15 * v3.len(d) && !(app.key === 'brain' && BR.st.mening); }
    let at = p.at; if (app.key === 'body' && ['brain'].includes(p.id)) at = p.at;
    const q = cam.project(at, w, h); if (q.w <= 0) vis = false;
    el.classList.toggle('on', vis); el.style.transform = `translate(${q.x}px,${q.y}px)`;
  }
  for (const [m, el] of markEls) { const q = cam.project(m.at(), w, h); el.classList.toggle('on', m.show() && q.w > 0); el.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%)`; }
}

/* ---------- panel tuvali ---------- */
const c2 = $('c2'), x2 = c2.getContext('2d');
function sizePanel() { const r = c2.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); const W = Math.max(1, Math.round(r.width * d)), H = Math.max(1, Math.round(r.height * d)); if (c2.width !== W || c2.height !== H) { c2.width = W; c2.height = H; } return [r.width, r.height, d]; }
c2.addEventListener('pointerdown', e => { const s = app.slide; if (!s || !s.panelClick) return; const r = c2.getBoundingClientRect(); s.panel.click(e.clientX - r.left, e.clientY - r.top); });

/* ---------- araç düğmeleri ---------- */
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
$('bLabels').addEventListener('click', () => { app.labels = !app.labels; $('bLabels').setAttribute('aria-pressed', app.labels); });
$('bSpin').addEventListener('click', () => { app.spin = !app.spin; $('bSpin').setAttribute('aria-pressed', app.spin); });
$('bReset').addEventListener('click', () => cam.set(fitCam(app.slide.cam || app.sc.cam)));
$('bFull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { } });
$('bGrid').addEventListener('click', () => { $('grid').hidden = !$('grid').hidden; });
$('grid').innerHTML = '<div class="gin">' + SLIDES.map((s, i) => `<button type="button" data-i="${i}"><b>${i + 1}</b><span>${s.title}</span></button>`).join('') + '</div>';
$('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); $('grid').hidden = true; });
window.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { step(1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { step(-1); e.preventDefault(); }
  else if (e.key === 'Escape') $('grid').hidden = true;
  else if (e.key === 'f' || e.key === 'F') $('bFull').click();
  else if (e.key === 'l' || e.key === 'L') $('bLabels').click();
});

/* ---------- fare / dokunma: döndür, yakınlaştır, tıkla ---------- */
const ptrs = new Map(); let drag = null, pinch = 0;
function ndc(e) { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)]; }
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, pan: e.button === 2 || e.shiftKey };
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const prev = ptrs.get(e.pointerId); if (!prev) return;
  if (ptrs.size === 2) { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { cam.g.dist = clamp(cam.g.dist * pinch / d, cam.minD, cam.maxD); cam.dist = cam.g.dist; } pinch = d; if (drag) drag.moved = 99; return; }
  if (!drag) return;
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.pan) { const b = cam.basis(), k = cam.dist * 0.0016; for (let i = 0; i < 3; i++) { const dv = (-b.r[i] * dx + b.u[i] * dy) * k; cam.g.target[i] += dv; cam.target[i] += dv; } }
  else { cam.g.yaw -= dx * 0.0055; cam.yaw -= dx * 0.0055; cam.g.pitch = clamp(cam.g.pitch + dy * 0.0055, -1.4, 1.4); cam.pitch = cam.g.pitch; }
});
const endPtr = e => {
  const was = ptrs.has(e.pointerId); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0;
  if (was && drag && drag.moved < 7 && performance.now() - drag.t < 600 && e.type === 'pointerup') {
    const s = app.slide, r = canvas.getBoundingClientRect();
    if (s.click) s.click(e.clientX - r.left, e.clientY - r.top);
    if (s.quiz) { const [x, y] = ndc(e); cam.update(R.w / R.h); s.pickHit(pickScene(BR.S, cam.ray(x, y))); }
  }
  if (!ptrs.size) drag = null;
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.g.dist = clamp(cam.g.dist * Math.exp(e.deltaY * 0.0011), cam.minD, cam.maxD); }, { passive: false });

/* ---------- döngü ---------- */
let last = performance.now(), pfr = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; app.t = now / 1000;
  const s = app.slide, sc = app.sc; sc.S.time = app.t;
  sc.update(dt, app.t);
  stepTracers(dt);
  if (s.frame) s.frame(dt);
  const wide = innerWidth > 820;
  cam.auto = (app.spin && s.spin && !drag) ? s.spin : 0;
  cam.gshift = s.panel && wide ? -0.42 : s.cover && wide ? 0.38 : 0; cam.gvs = s.panel && !wide ? 0.42 : s.cover && !wide ? -0.3 : 0;
  cam.step(dt); R.render(sc.S, cam, BG); updateOverlays();
  if (s.panel) { s.panel.step(dt); const [w, h, d] = sizePanel(); x2.setTransform(d, 0, 0, d, 0, 0); s.panel.draw(x2, w, h); }
  if (++pfr % 10 === 0) refreshCtrls();
  requestAnimationFrame(frame);
}
const startAt = (() => { const m = /^#s(\d+)$/.exec(location.hash); return m ? clamp(+m[1] - 1, 0, SLIDES.length - 1) : 0; })();
go(startAt, true);
requestAnimationFrame(frame);
window.__app = { R, app, BR, NU, BO, NET, RACE, cam, go, SLIDES, SimPupil, SimSound, SimBalance, SimBreath, SimThermo, SimANS };
