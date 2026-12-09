/* ============ Beyin sahnesi: birleştirme, görünüm anahtarları, BOS akışı ============ */
function buildBrainScene(P) {
  const S = new Scene(), root = S.root, N = {};
  const mk = (id, geo, m, pick) => { const n = mkNode(root, id, geo, m, pick === undefined ? { id } : pick); return n; };
  const base = { vc: 1, rim: 0.3, rimCol: [1, 0.72, 0.72], spec: 0.3, cut: 1 };
  N.cerebrum = mk('cerebrum', P.cerebrum, Object.assign({}, base, { tex: 0.55, texS: 0.17, shin: 30, spec: 0.35, cap: [0.94, 0.86, 0.79] }));
  N.cerebellum = mk('cerebellum', P.cerebellum, Object.assign({}, base, { cap: [0.88, 0.7, 0.64] }));
  N.midbrain = mk('midbrain', P.midbrain, Object.assign({}, base, { cap: [0.96, 0.82, 0.76] }));
  N.pons = mk('pons', P.pons, Object.assign({}, base, { cap: [0.97, 0.86, 0.78] }));
  N.medulla = mk('medulla', P.medulla, Object.assign({}, base, { cap: [0.95, 0.82, 0.77] }));
  N.spinal = mk('spinal', P.spinal, Object.assign({}, base, { cap: [0.98, 0.94, 0.84] }), { id: 'spinal' });
  N.thalamus = mk('thalamus', P.thalamus, Object.assign({}, base, { cap: [0.82, 0.72, 0.9] }));
  N.hypothalamus = mk('hypothalamus', P.hypothalamus, Object.assign({}, base, { cap: [0.96, 0.66, 0.7] }));
  N.corpus = mk('corpus', P.corpus, Object.assign({}, base, { cap: [0.98, 0.97, 0.93] }));
  N.fornix = mk('fornix', P.fornix, Object.assign({}, base, { cap: [0.99, 0.94, 0.7] }));
  N.vent = mk('vent', P.ventricles, { vc: 1, base: [1, 1, 1], alpha: 0.6, fres: 0.4, rim: 0.9, rimCol: [0.5, 0.95, 1], emis: [0, 0.14, 0.2], cut: 1, spec: 0.8, shin: 60 }, { id: 'bos' });
  N.vent.layer = 6;
  N.choroid = mk('choroid', P.choroid, { vc: 1, base: [1, 1, 1], emis: [0.25, 0.02, 0.04], rim: 0.5, rimCol: [1, 0.5, 0.5], cut: 1 }, { id: 'bos' });
  // meninksler (kama kesitli)
  const shell = (id, geo, m, layer, pickId) => { const n = mk(id, geo, Object.assign({ vc: 0, side: 'twopass', spec: 0.5 }, m), { id: pickId || id }); n.layer = layer; n.mat.alpha = 0; n.tg = { alpha: 0 }; n.visible = true; n.pickable = false; return n; };
  N.skull = shell('skull', P.skull, { base: [0.96, 0.93, 0.82], fres: 0.35, rim: 0.7, rimCol: [1, 0.97, 0.85] }, 1);
  N.dura = shell('dura', P.dura, { base: [0.72, 0.55, 0.9], fres: 0.4, rim: 0.8, rimCol: [0.8, 0.65, 1] }, 2);
  N.arachnoid = shell('arachnoid', P.arachnoid, { base: [0.92, 0.93, 1], fres: 0.5, rim: 0.7, rimCol: [0.9, 0.95, 1] }, 3);
  N.bosSub = shell('bosSub', P.bosSub, { base: [0.4, 0.88, 1], fres: 0.35, rim: 0.6, rimCol: [0.5, 0.95, 1], emis: [0, 0.1, 0.16] }, 4, 'bosSub');
  N.pia = shell('pia', P.pia, { base: [0.95, 0.42, 0.5], vc: 0, fres: 0.2, rim: 0.7, rimCol: [1, 0.6, 0.6], emis: [0.1, 0.0, 0.02], shin: 60, spec: 0.9 }, 5);
  const shellTarget = { skull: 0.4, dura: 0.5, arachnoid: 0.26, bosSub: 0.2, pia: 0.42 };
  const cen = [0, 0.4, -0.5];
  /* BOS parçacıkları */
  const sp = [];
  const ventPath = s => [[s * 1.7, 2.1, 0.4], [s * 1.0, 1.6, 1.4], [s * 0.4, 0.4, 1.0], [0, -0.6, 0.15], [0, -1.6, -0.4], [0, -3.0, -0.9], [0, -4.5, -1.5], [0, -6.2, -2.8]];
  const down = [[0, -7.0, -2.9], [0, -9, -2.7], [0, -12, -2.9], [0, -16, -3.2], [0, -21, -3.5]];
  const subarach = [[0, -7.0, -3.4], [0, -8.4, -5.3], [0, -8.6, -8.4], [0, -6, -10.2], [0, -2.5, -10.6], [0, 2.5, -9.9], [0, 5.6, -5.2], [0, 6.5, 0.4]];
  const flowPaths = [];
  for (const s of [-1, 1]) { flowPaths.push(spline([...ventPath(s), ...down])); flowPaths.push(spline([...ventPath(s), ...subarach])); flowPaths.push(spline([...ventPath(s), ...subarach])); }
  S.points.push(N.flow = new Points(150));
  const parts = [...Array(150)].map((_, i) => ({ p: Math.floor(Math.random() * flowPaths.length), t: Math.random(), v: 0.05 + Math.random() * 0.05, o: (Math.random() - 0.5) * 0.35 }));
  N.flow.visible = false;

  const st = { cut: 0, xray: 0, lobes: 0, color: 0, mening: 0, flow: 0, peel: 0, peelT: 0 };
  const PAL = { cerebellum: [0.92, 0.4, 0.34], midbrain: [0.96, 0.46, 0.74], pons: [0.34, 0.76, 0.99], medulla: [0.34, 0.88, 0.58], thalamus: [0.68, 0.48, 0.98], hypothalamus: [0.98, 0.34, 0.64], spinal: [1, 0.88, 0.46], corpus: [0.98, 0.96, 0.88], fornix: [1, 0.86, 0.35] };
  const ALIAS = {
    forebrain: ['cerebrum', 'thalamus', 'hypothalamus', 'corpus', 'fornix'], hindbrain: ['cerebellum', 'pons', 'medulla'], brain: ['cerebrum', 'cerebellum', 'midbrain', 'pons', 'medulla'],
    cns: ['cerebrum', 'cerebellum', 'midbrain', 'pons', 'medulla', 'spinal'], bos: ['bos', 'bosSub'], mening: ['dura', 'arachnoid', 'pia', 'skull', 'bosSub'],
  };
  let focusIds = [], hoverRegion = 0;
  const expand = ids => { const out = []; for (const i of ids) (ALIAS[i] || [i]).forEach(x => out.push(x)); return out; };
  const LOBES = { frontal: 1, parietal: 2, temporal: 3, occipital: 4 };
  const applyFocusBrain = () => {
    const ids = expand(focusIds), set = new Set(ids), lobe = ids.find(i => LOBES[i]);
    root.walk(n => {
      if (!n.pick || !n.mat) return; n.tg = n.tg || {};
      const isCer = n === N.cerebrum;
      const member = set.size === 0 || set.has(n.pick.id) || (isCer && (lobe || false));
      if (isCer) {
        n.mat.hiReg = lobe ? LOBES[lobe] : (hoverRegion && !set.size ? hoverRegion : 0);
        n.tg.hi = (set.size && member && !lobe) ? 0.3 : 0;
        n.tg.dim = (!set.size || set.has('cerebrum') || lobe) ? 1 : 0.32;
        return;
      }
      if (['skull', 'dura', 'arachnoid', 'bosSub', 'pia'].includes(n.name)) { n.tg.dim = (!set.size || member) ? 1 : 0.45; n.tg.hi = (set.size && member) ? 0.4 : 0; return; }
      n.tg.dim = member ? 1 : 0.3; n.tg.hi = (set.size && member) ? 0.5 : 0;
    });
  };
  const applyFlags = () => {
    S.cutOn = st.cut ? 1 : 0; S.clipX = 0;
    const c = N.cerebrum.mat;
    N.cerebrum.tg.alpha = st.xray ? 0.16 : 1; N.cerebrum.tg.fres = st.xray ? 0.55 : 0; c.side = st.xray ? 'twopass' : 'front';
    N.cerebrum.tg.lobes = (st.lobes || st.color) ? 1 : 0;
    for (const k in PAL) { const m = N[k].mat; if (st.color) { m.vc = 0; m.base = PAL[k]; } else { m.vc = 1; m.base = [1, 1, 1]; } }
    for (const k in shellTarget) { N[k].tg.alpha = st.mening ? shellTarget[k] : 0; N[k].pickable = !!st.mening; }
    if (st.mening) { N.cerebrum.cut = 0; }
    N.flow.visible = !!st.flow;
    st.peelT = st.mening ? 1 : 0;
  };
  for (const k of ['cerebrum']) N[k].tg = N[k].tg || {};
  const set = (o) => { Object.assign(st, o); applyFlags(); applyFocusBrain(); };
  const update = (dt, time) => {
    tick(root, dt);
    st.peel += (st.peelT - st.peel) * (1 - Math.exp(-dt * 2.5));
    const pe = st.peel, sc = { skull: 1 + 0.26 * pe, dura: 1 + 0.15 * pe, arachnoid: 1 + 0.06 * pe, bosSub: 1 + 0.025 * pe, pia: 1 };
    for (const k in sc) { const n = N[k], s = sc[k]; n.scl = [s, s, s]; n.pos = [cen[0] * (1 - s), cen[1] * (1 - s), cen[2] * (1 - s)]; }
    if (st.flow) for (let i = 0; i < parts.length; i++) {
      const q = parts[i]; q.t += dt * q.v; if (q.t > 1) { q.t = 0; q.p = Math.floor(Math.random() * flowPaths.length); }
      const p = flowPaths[q.p](q.t), fade = Math.min(1, q.t * 8, (1 - q.t) * 6);
      N.flow.set(i, [p[0] + q.o * 0.5, p[1] + q.o * 0.3, p[2] + q.o * 0.3], 0.34, [0.45, 0.95, 1, 0.9 * fade]);
    }
  };
  /* iğneler */
  const surf = (d, off = 0.25) => { d = v3.norm(d); const b = cerebrumBase(d); return { at: [b[0] + d[0] * off, b[1] + d[1] * off, b[2] + d[2] * off], n: d }; };
  const sp1 = surf([0.78, 0.42, 0.46]), sp2 = surf([0.55, 0.82, -0.12]), sp3 = surf([0.9, -0.42, 0.0]), sp4 = surf([0.62, 0.2, -0.76]);
  const pins = [
    { id: 'frontal', ...sp1, kind: 'surf', text: 'Alın lobu', topic: 7, part: 'frontal' },
    { id: 'parietal', ...sp2, kind: 'surf', text: 'Yan kafa lobu', topic: 7, part: 'parietal' },
    { id: 'temporal', ...sp3, kind: 'surf', text: 'Şakak lobu', topic: 7, part: 'temporal' },
    { id: 'occipital', ...sp4, kind: 'surf', text: 'Art kafa lobu', topic: 7, part: 'occipital' },
    { id: 'cerebellum', at: [3.3, -5.0, -8.6], n: [0.7, 0, -0.7], kind: 'surf', text: 'Beyincik', topic: 10, part: 'cerebellum' },
    { id: 'pons', at: [0, -5.6, 1.5], n: [0, 0, 1], kind: 'surf', text: 'Pons', topic: 11 },
    { id: 'medulla', at: [0, -9.2, -0.7], n: [0, 0, 1], kind: 'surf', text: 'Omurilik soğanı', topic: 12 },
    { id: 'spinal', at: [0.75, -17, -3.3], n: [1, 0, 0], kind: 'surf', text: 'Omurilik', topic: 3, part: 'cord' },
    { id: 'midbrain', at: [-0.2, -2.6, 0.6], kind: 'inside', text: 'Orta beyin', topic: 9 },
    { id: 'thalamus', at: [-1.35, -0.3, 0.1], kind: 'inside', text: 'Talamus', topic: 8, part: 'thalamus' },
    { id: 'hypothalamus', at: [-0.2, -1.9, 1.3], kind: 'inside', text: 'Hipotalamus', topic: 8, part: 'hypothalamus' },
    { id: 'corpus', at: [0, 3.0, 0.3], kind: 'inside', text: 'Nasırlı cisim', topic: 6, part: 'corpus' },
    { id: 'bos', at: [-2.3, 1.2, -2.2], kind: 'inside', text: 'Beyin karıncığı (BOS)', topic: 4 },
  ];
  applyFlags(); applyFocusBrain();
  return {
    S, N, st, update, pins, set, bg: [[0.07, 0.17, 0.46], [0.03, 0.08, 0.26], [0.01, 0.02, 0.09]],
    cam: { target: [0, -3, -1.5], dist: 36, yaw: 0.75, pitch: 0.28 }, camMin: 8, camMax: 90,
    focus: ids => { focusIds = ids || []; applyFocusBrain(); },
    hover: reg => { if (reg !== hoverRegion) { hoverRegion = reg; applyFocusBrain(); } },
  };
}
