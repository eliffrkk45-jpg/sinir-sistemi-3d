/* ============ Ortak yardımcılar ============ */
function tick(root, dt) {
  const k = 1 - Math.exp(-dt * 7);
  root.walk(n => {
    if (!n.mat || !n.tg) return;
    for (const key in n.tg) { const tv = n.tg[key]; if (Array.isArray(tv)) { for (let i = 0; i < 3; i++) n.mat[key][i] += (tv[i] - n.mat[key][i]) * k; } else n.mat[key] += (tv - n.mat[key]) * k; }
  });
}
function matches(n, set) {
  if (!n.pick) return false;
  return set.has(n.pick.id) || (n.pick.part && set.has(n.pick.id + '.' + n.pick.part));
}
function applyFocus(root, ids, hiAmt = 0.5) {
  const set = new Set(ids || []);
  root.walk(n => {
    if (!n.pick || !n.mat) return; n.tg = n.tg || {};
    if (!set.size) { n.tg.dim = 1; n.tg.hi = 0; return; }
    const m = matches(n, set); n.tg.dim = m ? 1 : 0.3; n.tg.hi = m ? hiAmt : 0;
  });
}
function mkNode(parent, id, geo, mat, pick) {
  const n = new Node(id, geo, Mat(mat)); if (pick) n.pick = pick; if (parent) parent.add(n); return n;
}
const fin = (g, col) => { if (col) g.tint(col); return g.finish(); };

/* ============ Nöron geometrileri ============ */
function dendriteTree(origin, dirs, len, r0, depth, rand, color) {
  const tubes = [];
  const branch = (p, d, L, r, dep) => {
    const j = L * 0.22, mid = v3.add(p, v3.add(v3.mul(d, L * 0.5), [(rand() - .5) * j, (rand() - .5) * j, (rand() - .5) * j]));
    const end = v3.add(p, v3.mul(d, L));
    tubes.push(Geo.tube({ path: spline([p, mid, end]), r: t => r * (1 - 0.55 * t), nSeg: 8, nRad: 6, color }));
    if (dep > 0) for (let k = 0; k < 2; k++) {
      const pert = [(rand() - .5) * 1.3, (rand() - .5) * 1.3, (rand() - .5) * 0.7];
      branch(end, v3.norm(v3.add(d, pert)), L * 0.68, r * 0.68, dep - 1);
    }
  };
  for (const d of dirs) branch(origin, v3.norm(d), len * (0.8 + rand() * 0.4), r0, depth);
  return Geo.merge(tubes);
}
function myelinSegs(path, ar, n, t0, t1, color) {
  const out = [], rv = [];
  for (let i = 0; i < n; i++) {
    const a = lerp(t0, t1, i / n), b = lerp(t0, t1, (i + 0.86) / n);
    out.push(Geo.tube({ path: t => path(lerp(a, b, t)), r: ar * 2.15, nSeg: 8, nRad: 12, color, tr: [a, b], caps: true }));
    if (i < n - 1) { const c = lerp(t0, t1, (i + 0.86) / n), d = lerp(t0, t1, (i + 1) / n); rv.push(Geo.tube({ path: t => path(lerp(c, d, t)), r: ar * 1.35, nSeg: 3, nRad: 10, color: [0.7, 0.95, 1], tr: [c, d], caps: false })); }
  }
  return { myelin: Geo.merge(out), ranvier: Geo.merge(rv) };
}
function boutons(pts, from, r, color) {
  const g = [];
  for (const p of pts) {
    g.push(Geo.tube({ path: spline([from, v3.lerp(from, p, 0.55), p]), r: 0.06, nSeg: 8, nRad: 6, color }));
    g.push(Geo.ellipsoid(r, r, r, 12, 8).tint(color).xf(p));
  }
  return Geo.merge(g);
}
function polarGeo(R, z0, z1, rfn) {
  const side = Geo.grid({ nu: 96, nv: 1, wrapU: true, outward: [0, 0, 0], pos: (u, v) => { const th = u * TAU, r = rfn(th); return [r * Math.cos(th), r * Math.sin(th), lerp(z0, z1, v)]; } });
  const cap = z => Geo.grid({ nu: 96, nv: 4, wrapU: true, outward: [0, 0, 0], pos: (u, v) => { const th = u * TAU, r = rfn(th) * v; return [r * Math.cos(th), r * Math.sin(th), z]; } });
  return Geo.merge([side, cap(z1), cap(z0)]);
}
const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };

/* ============ Sahne ============ */
function buildNeuronScene() {
  const S = new Scene(), root = S.root, N = {}, rand = rng(11);
  const C = { sens: [0.36, 0.66, 1.0], inter: [1.0, 0.46, 0.8], motor: [1.0, 0.72, 0.26], myelin: [0.98, 0.95, 0.8] };
  const neuMat = c => ({ base: c, alpha: 0.92, rim: 0.7, rimCol: c, fres: 0.25, spec: 0.5, shin: 60, emis: c.map(v => v * 0.1), vc: 0, side: 'front' });

  /* omurilik kesiti */
  const grayR = th => 0.95 + 2.3 * gauss(angd(th, 63 * Math.PI / 180), 0.2) + 2.3 * gauss(angd(th, 117 * Math.PI / 180), 0.2) + 1.8 * gauss(angd(th, 235 * Math.PI / 180), 0.3) + 1.8 * gauss(angd(th, 305 * Math.PI / 180), 0.3);
  N.white = mkNode(root, 'white', fin(polarGeo(4.7, -1.6, 1.6, () => 4.7), [0.95, 0.92, 0.82]), { base: [1, 1, 1], alpha: 0.42, fres: 0.5, rim: 0.7, rimCol: [1, 0.95, 0.8], vc: 1, side: 'twopass', spec: 0.3 }, { id: 'cord', part: 'white' });
  N.white.layer = 2;
  N.gray = mkNode(root, 'gray', fin(polarGeo(0, -1.62, 1.62, grayR), [0.78, 0.55, 0.6]), { base: [1, 1, 1], alpha: 0.78, fres: 0.2, rim: 0.5, rimCol: [1, 0.7, 0.8], vc: 1, side: 'twopass', spec: 0.3 }, { id: 'cord', part: 'gray' });
  N.gray.layer = 3;
  N.canal = mkNode(root, 'canal', fin(Geo.tube({ path: t => [0, 0, lerp(-1.6, 1.6, t)], r: 0.14, nSeg: 4, nRad: 10, caps: false }), [0.45, 0.88, 1]), { base: [1, 1, 1], alpha: 0.9, emis: [0.1, 0.25, 0.3], vc: 1 }, { id: 'cord', part: 'canal' });

  /* duyu nöronu */
  const sPath = spline([[-17.8, 5.0, 0], [-14, 5.7, 0], [-10, 6.15, 0], [-6.4, 6.0, 0], [-3.9, 5.6, 0], [-2.3, 4.2, 0], [-1.55, 2.8, 0], [-1.15, 1.5, 0]]);
  N.sensAxon = mkNode(root, 'sensAxon', fin(Geo.tube({ path: sPath, r: 0.16, nSeg: 80, nRad: 10, color: C.sens }), null), Object.assign(neuMat(C.sens), { vc: 1, pOn: 1, p: -1, pCol: [0.7, 0.95, 1] }), { id: 'sensory', part: 'axon' });
  const sm = myelinSegs(sPath, 0.16, 12, 0.14, 0.9, C.myelin);
  N.sensMy = mkNode(root, 'sensMy', fin(sm.myelin), { base: [1, 1, 1], alpha: 0.55, fres: 0.5, rim: 0.8, rimCol: [1, 1, 0.9], vc: 1, pOn: 1, p: -1, pCol: [0.8, 0.95, 1], spec: 0.6, side: 'front' }, { id: 'sensory', part: 'myelin' });
  N.sensRv = mkNode(root, 'sensRv', fin(sm.ranvier), { base: [1, 1, 1], alpha: 0.95, vc: 1, emis: [0.05, 0.2, 0.25], pOn: 1, p: -1 }, { id: 'sensory', part: 'ranvier' });
  N.sensSoma = mkNode(root, 'sensSoma', fin(Geo.merge([Geo.ellipsoid(0.85, 0.8, 0.8, 24, 16), Geo.tube({ path: t => [-6.4, lerp(6.0, 6.8, t), 0], r: 0.11, nSeg: 4, nRad: 8, caps: false })]), C.sens), neuMat(C.sens), { id: 'sensory', part: 'soma' });
  N.sensSoma.pos = [-6.4, 7.0, 0];
  N.sensSoma.geo = null; // soma geo aşağıda yeniden kurulur
  { const g = Geo.merge([Geo.ellipsoid(0.85, 0.8, 0.8, 24, 16), Geo.tube({ path: t => [0, lerp(-1.0, -0.4, t), 0], r: 0.11, nSeg: 4, nRad: 8, caps: false })]); N.sensSoma.geo = fin(g, C.sens); }
  N.sensNuc = mkNode(N.sensSoma, 'sensNuc', fin(Geo.ellipsoid(0.38, 0.38, 0.38, 14, 10), [0.2, 0.3, 0.7]), { base: [1, 1, 1], alpha: 1, vc: 1, rim: 0.6, rimCol: [0.5, 0.7, 1], emis: [0.05, 0.08, 0.2] }, { id: 'sensory', part: 'soma' });
  // reseptör uçları
  const rec = [];
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; rec.push(Geo.tube({ path: spline([[-17.8, 5.0, 0], [-18.4 + Math.sin(a) * 0.4, 5.0 + Math.sin(a) * 0.9, Math.cos(a) * 0.4 * (i % 2 ? 1 : -1)], [-19.1, 5.0 + Math.sin(a) * 1.7, Math.sin(a * 2) * 1.0]]), r: t => 0.09 * (1 - t * 0.4), nSeg: 8, nRad: 6, color: C.sens })); rec.push(Geo.ellipsoid(0.16, 0.16, 0.16, 10, 8).tint([0.7, 0.95, 1]).xf([-19.1, 5.0 + Math.sin(a) * 1.7, Math.sin(a * 2) * 1.0])); }
  N.receptor = mkNode(root, 'receptor', fin(Geo.merge(rec)), { base: [1, 1, 1], alpha: 0.95, vc: 1, emis: [0.05, 0.1, 0.16], rim: 0.7, rimCol: [0.5, 0.9, 1] }, { id: 'sensory', part: 'receptor' });
  N.sensTerm = mkNode(root, 'sensTerm', fin(boutons([[-0.7, 1.2, 0.5], [-1.5, 0.9, -0.4], [-0.5, 0.7, -0.5]], [-1.15, 1.5, 0], 0.17, C.sens)), { base: [1, 1, 1], vc: 1, alpha: 0.95, rim: 0.6, rimCol: [0.6, 0.9, 1], emis: [0.05, 0.1, 0.2] }, { id: 'sensory', part: 'terminal' });
  // iki nöronlu refleks için uzantı
  const extPath = spline([[-1.15, 1.5, 0], [-0.55, 0.35, 0.1], [0.3, -0.7, 0.1], [0.75, -1.2, 0]]);
  N.sensExt = mkNode(root, 'sensExt', fin(Geo.tube({ path: extPath, r: 0.14, nSeg: 20, nRad: 10, color: C.sens }), null), Object.assign(neuMat(C.sens), { vc: 1, pOn: 1, p: -1, pCol: [0.7, 0.95, 1] }), { id: 'sensory', part: 'axon' });
  N.sensExt.visible = false;

  /* ara nöron */
  const iSoma = [-0.45, 0.5, 0.0];
  N.interSoma = mkNode(root, 'interSoma', fin(Geo.ellipsoid(0.52, 0.5, 0.5, 20, 14), C.inter), neuMat(C.inter), { id: 'inter', part: 'soma' }); N.interSoma.pos = iSoma;
  N.interNuc = mkNode(N.interSoma, 'interNuc', fin(Geo.ellipsoid(0.22, 0.22, 0.22, 10, 8), [0.6, 0.15, 0.4]), { base: [1, 1, 1], vc: 1, alpha: 1, emis: [0.15, 0.03, 0.1] }, { id: 'inter', part: 'soma' });
  N.interDend = mkNode(root, 'interDend', fin(dendriteTree(iSoma, [[-1, 0.9, 0.3], [-0.6, 1, -0.4], [-1, 0.1, 0.1], [-0.4, -0.5, 0.8], [0.4, 0.9, -0.3], [-0.8, -0.8, -0.3]], 0.75, 0.075, 2, rand, C.inter)), Object.assign(neuMat(C.inter), { vc: 1 }), { id: 'inter', part: 'dendrite' });
  const iPath = spline([[-0.2, 0.15, 0], [0.2, -0.3, 0.1], [0.6, -0.65, 0.1], [0.85, -0.95, 0]]);
  N.interAxon = mkNode(root, 'interAxon', fin(Geo.tube({ path: iPath, r: 0.085, nSeg: 20, nRad: 8, color: C.inter }), null), Object.assign(neuMat(C.inter), { vc: 1, pOn: 1, p: -1, pCol: [1, 0.8, 0.95] }), { id: 'inter', part: 'axon' });
  N.interTerm = mkNode(root, 'interTerm', fin(boutons([[1.05, -0.8, 0.45], [0.7, -1.25, -0.4], [1.3, -1.15, -0.2]], [0.85, -0.95, 0], 0.14, C.inter)), { base: [1, 1, 1], vc: 1, alpha: 0.95, emis: [0.15, 0.04, 0.1] }, { id: 'inter', part: 'terminal' });
  // beyne giden yol
  const aPath = spline([[-0.45, 0.8, 0], [-0.4, 1.3, -1.6], [-0.3, 2.2, -4.2], [0.1, 3.6, -8.5], [0.7, 6.0, -13.5]]);
  N.ascend = mkNode(root, 'ascend', fin(Geo.tube({ path: aPath, r: 0.09, nSeg: 40, nRad: 6, color: [0.6, 0.85, 1] }), null), { base: [1, 1, 1], alpha: 0.45, vc: 1, emis: [0.05, 0.1, 0.18], pOn: 1, p: -1, pCol: [0.7, 0.95, 1], pW: 0.08, rim: 0.8, rimCol: [0.6, 0.9, 1], fres: 0.2 }, { id: 'inter', part: 'axon' });

  /* motor nöron */
  const mSoma = [1.45, -1.55, 0.0];
  N.motSoma = mkNode(root, 'motSoma', fin(Geo.ellipsoid(0.95, 0.9, 0.9, 28, 18), C.motor), neuMat(C.motor), { id: 'motor', part: 'soma' }); N.motSoma.pos = mSoma;
  N.motNuc = mkNode(N.motSoma, 'motNuc', fin(Geo.ellipsoid(0.42, 0.42, 0.42, 14, 10), [0.75, 0.4, 0.05]), { base: [1, 1, 1], vc: 1, alpha: 1, emis: [0.2, 0.08, 0.0] }, { id: 'motor', part: 'soma' });
  N.motDend = mkNode(root, 'motDend', fin(dendriteTree(mSoma, [[-1, 0.7, 0.2], [-0.3, 1, -0.5], [0.8, 0.9, 0.3], [1, 0.1, -0.3], [-1, -0.2, 0.7], [0.3, 0.4, 1], [1, -0.6, 0.3], [-0.6, -0.4, -0.9]], 1.5, 0.11, 2, rand, C.motor)), Object.assign(neuMat(C.motor), { vc: 1 }), { id: 'motor', part: 'dendrite' });
  const mPath = spline([[1.75, -2.3, 0], [2.05, -3.3, 0], [2.7, -4.6, 0], [4.8, -5.7, 0], [8.4, -6.45, 0], [11.4, -6.7, 0], [13.6, -6.55, 0]]);
  N.motAxon = mkNode(root, 'motAxon', fin(Geo.tube({ path: mPath, r: 0.17, nSeg: 90, nRad: 10, color: C.motor }), null), Object.assign(neuMat(C.motor), { vc: 1, pOn: 1, p: -1, pCol: [1, 0.95, 0.6] }), { id: 'motor', part: 'axon' });
  const mm = myelinSegs(mPath, 0.17, 12, 0.13, 0.99, C.myelin);
  N.motMy = mkNode(root, 'motMy', fin(mm.myelin), { base: [1, 1, 1], alpha: 0.55, fres: 0.5, rim: 0.8, rimCol: [1, 1, 0.9], vc: 1, pOn: 1, p: -1, pCol: [1, 0.95, 0.65], spec: 0.6, side: 'front' }, { id: 'motor', part: 'myelin' });
  N.motRv = mkNode(root, 'motRv', fin(mm.ranvier), { base: [1, 1, 1], alpha: 0.95, vc: 1, emis: [0.05, 0.2, 0.25], pOn: 1, p: -1 }, { id: 'motor', part: 'ranvier' });
  const mt = [[15.2, -5.75, 0.8], [16.8, -5.45, -0.6], [18.4, -5.35, 0.7], [20.0, -5.4, -0.5], [21.6, -5.55, 0.4]];
  N.motTerm = mkNode(root, 'motTerm', fin(boutons(mt, [13.6, -6.55, 0], 0.26, C.motor)), { base: [1, 1, 1], vc: 1, alpha: 0.95, rim: 0.6, rimCol: [1, 0.8, 0.4], emis: [0.12, 0.07, 0.0] }, { id: 'motor', part: 'terminal' });

  /* kas */
  const muscleLen = 16, mx0 = 11.8, my = -7.6;
  N.muscleG = new Node('muscleG'); root.add(N.muscleG); N.muscleG.pos = [mx0 + muscleLen / 2, my, 0];
  N.muscle = mkNode(N.muscleG, 'muscle', fin(Geo.tube({
    path: t => [lerp(-muscleLen / 2, muscleLen / 2, t), 0, 0], nSeg: 60, nRad: 28, caps: true,
    r: t => 0.4 + 2.05 * Math.pow(Math.sin(Math.PI * t), 0.85),
    color: (t, a) => { const f = 1 + 0.07 * Math.sin(a * 12) * Math.sin(t * 60); const tn = smooth(0.1, 0.0, t) + smooth(0.9, 1.0, t); const c = mix3([0.8 * f, 0.2 * f, 0.22 * f], [0.92, 0.86, 0.74], tn); return c; },
  }), null), { base: [1, 1, 1], vc: 1, rim: 0.4, rimCol: [1, 0.5, 0.5], spec: 0.4, shin: 30 }, { id: 'muscle' });

  /* deri */
  const skinG = new Node('skinG'); root.add(skinG); N.skinG = skinG; skinG.pos = [-17.2, 0, 0];
  const lay = (h, y, c) => Geo.box(9.8, h, 6.4, c).xf([0, y, 0]);
  N.skin = mkNode(skinG, 'skin', fin(Geo.merge([lay(0.5, 7.15, [0.92, 0.72, 0.58]), lay(3.0, 5.4, [0.95, 0.62, 0.58]), lay(2.2, 2.8, [0.97, 0.86, 0.52])])), { base: [1, 1, 1], vc: 1, alpha: 0.62, fres: 0.35, rim: 0.5, rimCol: [1, 0.8, 0.7], spec: 0.2, side: 'twopass' }, { id: 'skin' });
  N.skin.layer = 2;
  /* uyaran: sıcak cisim ve çekiç */
  N.stimG = new Node('stimG'); root.add(N.stimG); N.stimG.pos = [-17.2 - 0.6, 0, 0];
  N.hot = mkNode(N.stimG, 'hot', fin(Geo.ellipsoid(1.0, 1.0, 1.0, 24, 16), [1, 0.5, 0.12]), { base: [1, 1, 1], vc: 1, emis: [0.7, 0.25, 0.03], rim: 1.0, rimCol: [1, 0.7, 0.2], spec: 0.2 }, { id: 'stimulus' });
  N.hot.pos = [0, 8.55, 0];
  N.hotGlow = mkNode(N.stimG, 'hotGlow', fin(Geo.ellipsoid(1.6, 1.6, 1.6, 20, 12), [1, 0.5, 0.1]), { base: [1, 1, 1], vc: 1, alpha: 0.18, fres: 0.5, blend: 'add', rim: 0, emis: [0.5, 0.2, 0] }, null);
  N.hotGlow.pos = [0, 8.55, 0];
  N.hamG = new Node('hamG'); N.stimG.add(N.hamG); N.hamG.pos = [5.2, 14.5, 0];
  const hamGeo = Geo.merge([Geo.tube({ path: t => [0, lerp(0, -5.6, t), 0], r: 0.16, nSeg: 4, nRad: 10, color: [0.62, 0.45, 0.32], caps: true }), Geo.box(1.9, 1.15, 1.1, [0.78, 0.8, 0.88]).xf([0, -6.0, 0]), Geo.ellipsoid(0.45, 0.4, 0.45, 10, 8).tint([0.9, 0.5, 0.45]).xf([0, 0.1, 0])]);
  N.hammer = mkNode(N.hamG, 'hammer', fin(hamGeo), { base: [1, 1, 1], vc: 1, rim: 0.5, rimCol: [0.7, 0.85, 1], spec: 0.6 }, { id: 'stimulus' });
  N.hamG.visible = false;
  S.points.push(N.heat = new Points(26)); S.points.push(N.glow = new Points(8)); S.points.push(N.blk = new Points(2));
  N.blkX = mkNode(root, 'blkX', fin(Geo.merge([Geo.box(2.6, 0.5, 0.5).xf([0, 0, 0], [0, 0, 0.785]), Geo.box(2.6, 0.5, 0.5).xf([0, 0, 0], [0, 0, -0.785])]), [1, 0.15, 0.15]), { base: [1, 1, 1], vc: 1, emis: [0.6, 0.02, 0.02], rim: 1, rimCol: [1, 0.6, 0.5], spec: 0.6 }, null);
  N.blkX.layer = 9; N.blkX.visible = false;

  /* durum */
  const st = { block: null, bf: 0, mode: 3, t: -1, playing: false, speed: 1, glows: [], flash: { sens: 0, inter: 0, motor: 0, term1: 0, term2: 0, end: 0 }, contract: 0 };
  const setMode = m => {
    st.mode = m; const three = m === 3;
    N.interSoma.visible = N.interDend.visible = N.interAxon.visible = N.interTerm.visible = N.ascend.visible = three;
    N.sensExt.visible = !three; N.hot.visible = N.hotGlow.visible = three; N.hamG.visible = !three; N.sensTerm.visible = three;
    reset();
  };
  const reset = () => { st.t = -1; st.playing = false; st.contract = 0; for (const k in st.flash) st.flash[k] = 0; for (const k of ['sensAxon', 'sensMy', 'sensRv', 'sensExt', 'interAxon', 'ascend', 'motAxon', 'motMy', 'motRv']) N[k].mat.p = -1; N.skinG.pos[1] = 0; N.muscleG.scl = [1, 1, 1]; N.hamG.rot[2] = 1.0; N.stimG.pos[1] = 0; };
  const play = () => { reset(); st.t = 0; st.playing = true; };
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const pulseP = (t, a, b) => { if (t < a || t > b + 0.4) return -1; return lerp(-0.12, 1.25, seg(t, a, b + 0.4)); };

  const update = (dt, time) => {
    tick(root, dt);
    const sp = st.speed;
    if (st.playing) { st.t += dt * sp; }
    const t = st.t, three = st.mode === 3;
    // zamanlama
    const T = three ? { sens: [0.5, 2.2], term1: 2.35, inter: [2.4, 3.1], term2: 3.2, mot: [3.3, 5.2], end: 5.3, con: 5.35 } : { sens: [0.7, 2.3], ext: [2.35, 2.9], term2: 3.0, mot: [3.1, 5.0], end: 5.1, con: 5.15 };
    if (st.playing) {
      const ps = pulseP(t, T.sens[0], T.sens[1]);
      for (const k of ['sensAxon', 'sensMy', 'sensRv']) N[k].mat.p = ps;
      if (three) { N.interAxon.mat.p = pulseP(t, T.inter[0], T.inter[1]); N.ascend.mat.p = pulseP(t, 2.5, 5.8); N.sensExt.mat.p = -1; }
      else { N.sensExt.mat.p = pulseP(t, T.ext[0], T.ext[1]); }
      const pm = pulseP(t, T.mot[0], T.mot[1]);
      for (const k of ['motAxon', 'motMy', 'motRv']) N[k].mat.p = pm;
      const f = (x, a, b) => Math.exp(-Math.pow((t - a) / b, 2)) * (t >= a ? 1 : 0.0);
      st.flash.sens = Math.max(f(t, T.sens[0] - 0.1, 0.35), 0);
      st.flash.term1 = three ? f(t, T.term1, 0.35) : 0; st.flash.inter = three ? Math.max(f(t, T.term1 + 0.2, 0.5), f(t, T.inter[0], 0.3)) : 0;
      st.flash.term2 = f(t, T.term2, 0.35); st.flash.motor = Math.max(f(t, T.term2 + 0.15, 0.5), 0); st.flash.end = f(t, T.end, 0.4);
      const c0 = T.con; st.contract = smooth(c0, c0 + 0.55, t) * (1 - smooth(c0 + 1.5, c0 + 2.3, t));
      if (st.block) {
        const bk = st.block, kill = ks => { for (const k of ks) N[k].mat.p = -1; }, zf = ks => { for (const k of ks) st.flash[k] = 0; };
        if (bk === 'sens') { if (ps >= 0.5 && ps < 0.6) st.bf = 1; if (ps > 0.5) kill(['sensAxon', 'sensMy', 'sensRv']); kill(['interAxon', 'ascend', 'sensExt', 'motAxon', 'motMy', 'motRv']); zf(['term1', 'inter', 'term2', 'motor', 'end']); }
        else if (bk === 'inter') { if (t > T.term1 && t < T.term1 + 0.08) st.bf = 1; kill(['interAxon', 'ascend', 'sensExt', 'motAxon', 'motMy', 'motRv']); zf(['inter', 'term2', 'motor', 'end']); }
        else if (bk === 'motor') { if (pm >= 0.5 && pm < 0.6) st.bf = 1; if (pm > 0.5) kill(['motAxon', 'motMy', 'motRv']); zf(['end']); }
        st.contract = 0;
      }
      // saplama / çekiç
      if (!three) { const a = t < 0.7 ? lerp(1.0, 0.0, smooth(0.15, 0.55, t)) : lerp(0.0, 0.9, smooth(0.62, 1.1, t)); N.hamG.rot[2] = a; N.skinG.pos[1] = -0.5 * gauss(t - 0.58, 0.12); }
      else N.hot.mat.emis = [0.7 + 0.5 * seg(t, 0, 0.5), 0.25 + 0.2 * seg(t, 0, 0.5), 0.03];
      N.skinG.pos[1] = three ? -2.4 * st.contract : N.skinG.pos[1] - 1.8 * st.contract;
      if (t > 8.2) { st.playing = false; reset(); }
    } else { N.hot.mat.emis = [0.6 + 0.12 * Math.sin(time * 3), 0.22, 0.03]; }
    st.bf = Math.max(0, (st.bf || 0) - dt * 1.6);
    if (st.block) { const bp = st.block === 'sens' ? sPath(0.5) : st.block === 'inter' ? iSoma : mPath(0.5); const pu = 0.5 + 0.5 * Math.sin(time * 5); N.blk.set(0, bp, 3 + 4 * st.bf + 0.6 * pu, [1, 0.18, 0.15, 0.55 + 0.45 * Math.max(st.bf, pu * 0.5)]); N.blk.set(1, bp, 5 + 9 * st.bf, [1, 0.3, 0.2, 0.2 + 0.5 * st.bf]); N.blkX.visible = true; N.blkX.pos = v3.add(bp, [0, 0, 1.2]); const sc = 1 + 0.5 * st.bf + 0.06 * pu; N.blkX.scl = [sc, sc, sc]; N.blkX.mat.emis = [0.6 + 0.4 * st.bf, 0.02, 0.02]; } else { N.blk.hide(0); N.blk.hide(1); N.blkX.visible = false; }
    N.muscleG.scl = [1 - 0.2 * st.contract, 1 + 0.32 * st.contract, 1 + 0.32 * st.contract];
    // parlamalar
    const gl = (n, k, base) => { const e = st.flash[k]; n.mat.emis = base.map(v => v * (1 + 7 * e)); };
    gl(N.sensSoma, 'sens', [0.036, 0.066, 0.1]); gl(N.interSoma, 'inter', [0.1, 0.046, 0.08]); gl(N.motSoma, 'motor', [0.1, 0.072, 0.026]);
    N.sensTerm.mat.emis = [0.05 + 0.5 * st.flash.term1, 0.1 + 0.55 * st.flash.term1, 0.2 + 0.7 * st.flash.term1];
    N.interTerm.mat.emis = [0.15 + 0.6 * st.flash.term2, 0.04 + 0.2 * st.flash.term2, 0.1 + 0.45 * st.flash.term2];
    N.motTerm.mat.emis = [0.12 + 0.9 * st.flash.end, 0.07 + 0.6 * st.flash.end, 0.0 + 0.2 * st.flash.end];
    N.muscle.mat.emis = [0.35 * st.contract, 0.06 * st.contract, 0.04 * st.contract];
    // ısı parçacıkları
    for (let i = 0; i < N.heat.n; i++) {
      const ph = ((time * 0.35 + i / N.heat.n) % 1), a = i * 2.399;
      if (st.mode === 3) N.heat.set(i, [-17.8 + Math.cos(a) * 0.7 * (1 + ph * 0.4), 9.6 + ph * 4.4 + st.contract * 0, Math.sin(a) * 0.7], 0.35 * (1 - ph * 0.5), [1, 0.55 + 0.3 * ph, 0.2, 0.55 * (1 - ph)]); else N.heat.hide(i);
    }
    // darbe parlamaları (sinyal başı)
    let gi = 0; const paths = [[sPath, N.sensAxon, [0.7, 0.95, 1]], [extPath, N.sensExt, [0.7, 0.95, 1]], [iPath, N.interAxon, [1, 0.7, 0.95]], [aPath, N.ascend, [0.7, 0.95, 1]], [mPath, N.motAxon, [1, 0.9, 0.5]]];
    for (const [pf, node, col] of paths) {
      const p = node.mat.p;
      if (node.visible && st.playing && p > 0 && p < 1) N.glow.set(gi++, pf(p), 0.95, [col[0], col[1], col[2], 0.95]);
    }
    for (; gi < N.glow.n; gi++) N.glow.hide(gi);
  };

  /* iğne (pin) noktaları */
  const pins = [
    { id: 'sensory', at: [-10, 6.4, 0], text: 'Duyu nöronu', topic: 1 },
    { id: 'inter', at: [-0.45, 1.3, 0.6], text: 'Ara nöron', topic: 1, when: () => st.mode === 3 },
    { id: 'motor', at: [6, -4.9, 0.4], text: 'Motor nöron', topic: 1 },
    { id: 'cord', at: [3.4, 3.4, 1.7], text: 'Omurilik', topic: 3 },
    { id: 'muscle', at: [19.8, -4.6, 1.6], text: 'Kas (efektör)', topic: 2 },
    { id: 'receptor', at: [-19.2, 6.8, 0], text: 'Reseptör', topic: 2 },
  ];
  setMode(3);
  return {
    S, N, st, update, pins, setMode, play, reset, bg: [[0.07, 0.16, 0.42], [0.03, 0.08, 0.24], [0.01, 0.02, 0.08]],
    cam: { target: [2.5, 0.5, 0], dist: 50, yaw: 0.28, pitch: 0.16 }, camMin: 8, camMax: 90,
    focus: ids => applyFocus(root, ids, 0.5),
  };
}
