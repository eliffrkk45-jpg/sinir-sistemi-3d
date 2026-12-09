/* ============ Vücut sahnesi (çevresel + otonom sinir sistemi) ============ */
function buildBodyScene(P) {
  const S = new Scene(), root = S.root, N = {}, rand = rng(5);
  const zc = y => y > 140 ? lerp(-2, -4.2, smooth(154, 140, y)) : y > 124 ? lerp(-4.2, -5.6, smooth(140, 124, y)) : lerp(-5.6, -4.4, smooth(124, 97, y));
  const GOLD = [1.0, 0.76, 0.26];

  /* gövde kabuğu */
  const prof = (v, a) => {
    const y = lerp(146, 86, v);
    const rx = lerp(17, 15.5, smooth(0, 0.3, v)) * (1 - 0.2 * smooth(0.3, 0.62, v)) * (1 + 0.2 * smooth(0.62, 1, v)), rz = 9.4 + 1.0 * smooth(0.2, 0.5, v);
    let f = 1; const e = 0.05; if (v < e) f = Math.sqrt(Math.max(0, 1 - Math.pow((e - v) / e, 2))); if (v > 1 - e) f = Math.sqrt(Math.max(0, 1 - Math.pow((v - 1 + e) / e, 2)));
    return [Math.cos(a) * rx * f, y, Math.sin(a) * rz * f + 0.5];
  };
  const parts = [];
  parts.push(Geo.grid({ nu: 40, nv: 40, wrapU: true, outward: [0, 116, 0], pos: (u, v) => prof(v, u * TAU) }));
  parts.push(Geo.ellipsoid(8.4, 10.8, 9.8, 32, 22).xf([0, 163.5, 0.4]));
  parts.push(Geo.tube({ path: t => [0, lerp(154, 140, t), -0.5], r: 5.2, nSeg: 6, nRad: 20, caps: false }));
  const armPath = s => spline([[s * 16.5, 142, 0], [s * 24, 127, 0], [s * 28, 108, 2], [s * 30.5, 92, 6], [s * 31.5, 80, 8]]);
  const legPath = s => spline([[s * 8, 90, 0], [s * 10, 69, 2], [s * 10, 48, 3.5], [s * 9.6, 28, 0], [s * 9.6, 6, 0]]);
  for (const s of [-1, 1]) {
    parts.push(Geo.tube({ path: armPath(s), r: t => lerp(4.8, 2.5, t) + 0.5 * Math.sin(t * 5), nSeg: 24, nRad: 14 }));
    parts.push(Geo.tube({ path: legPath(s), r: t => lerp(7.6, 3.2, t) + 0.9 * Math.sin(t * 6), nSeg: 28, nRad: 14 }));
    parts.push(Geo.ellipsoid(3.8, 2.8, 8.5, 14, 10).xf([s * 9.6, 3, 5]));
  }
  N.shell = mkNode(root, 'shell', fin(Geo.merge(parts), [0.35, 0.65, 1.0]), { base: [1, 1, 1], vc: 1, alpha: 0.075, fres: 0.5, rim: 0.9, rimCol: [0.4, 0.8, 1], spec: 0.5, side: 'twopass' }, null);
  N.shell.layer = 1;

  /* beyin (head içinde) – sahneler arasında paylaşılan geometri */
  N.brain = new Node('brain'); root.add(N.brain); N.brain.pos = [0, 167, 0.6]; N.brain.scl = [0.95, 0.95, 0.95];
  const bm = { vc: 1, rim: 0.3, rimCol: [1, 0.7, 0.7], spec: 0.3 };
  mkNode(N.brain, 'cerebrum', P.cerebrum, Object.assign({ tex: 0.5, texS: 0.17, shin: 30 }, bm), { id: 'brain' });
  mkNode(N.brain, 'cerebellum', P.cerebellum, bm, { id: 'brain' });
  for (const k of ['midbrain', 'pons', 'medulla']) mkNode(N.brain, k, P[k], bm, { id: 'brain' });

  /* omurilik + omurlar */
  const cordPath = spline([[0, 156, -2.1], [0, 140, -4.2], [0, 124, -5.6], [0, 108, -5.2], [0, 97, -4.4]]);
  N.cord = mkNode(root, 'cord', fin(Geo.tube({ path: cordPath, r: 0.7, nSeg: 60, nRad: 14, color: [0.97, 0.92, 0.8] }), null), { base: [1, 1, 1], vc: 1, emis: [0.08, 0.07, 0.04], rim: 0.5, rimCol: [1, 0.9, 0.6], spec: 0.4 }, { id: 'cord' });
  const vb = [];
  for (let i = 0; i < 24; i++) { const y = lerp(152, 98, i / 23), z = zc(y); vb.push(Geo.tube({ path: t => [0, y + lerp(-0.9, 0.9, t), z], r: lerp(2.3, 3.2, i / 23), nSeg: 2, nRad: 14, caps: false, color: [0.9, 0.88, 0.8] })); }
  N.verts = mkNode(root, 'verts', fin(Geo.merge(vb)), { base: [1, 1, 1], vc: 1, alpha: 0.22, fres: 0.4, rim: 0.7, rimCol: [0.9, 0.9, 1], side: 'twopass' }, null);
  N.verts.layer = 2;

  /* sinirler */
  const spinalG = [], cranialG = [], limbG = [], symG = [], parG = [], paths = [];
  const addTube = (list, pts, r, kind) => { const pf = pts instanceof Function ? pts : spline(pts); list.push(Geo.tube({ path: pf, r, nSeg: 18, nRad: 6, color: kind === 'sym' ? [1, 0.45, 0.25] : kind === 'par' ? [0.35, 0.9, 0.8] : GOLD })); paths.push({ f: pf, kind: kind || 'som' }); return pf; };
  for (let i = 0; i < 31; i++) for (const s of [-1, 1]) {
    const y = lerp(152, 98, i / 30), z = zc(y);
    let pts;
    if (i < 9) pts = [[s * 0.7, y, z], [s * 5, y - 1.5, z + 2], [s * 12, y - 4, z + 3], [s * 16, 143, 0]];
    else if (i < 20) pts = [[s * 0.7, y, z], [s * 6, y - 1, -8], [s * 13.2, y - 3, -3], [s * 12.6, y - 5, 5], [s * 5.5, y - 6, 9.6]];
    else pts = [[s * 0.7, y, z], [s * 4, y - 3, z + 1], [s * 8, 91, -1], [s * 8, 90, 0]];
    addTube(spinalG, pts, 0.17);
  }
  for (const s of [-1, 1]) {
    const ap = armPath(s), lp = legPath(s);
    for (const [off, r] of [[[0, 0, 1.4], 0.3], [[0.9, 0, -0.9], 0.26], [[-0.9, 0, -0.5], 0.22]]) addTube(limbG, t => v3.add(ap(t * 0.96 + 0.02), [off[0] * s, off[1], off[2]]), r);
    for (const [off, r] of [[[0, 0, 2.4], 0.4], [[1.6, 0, -1.4], 0.3], [[-1.6, 0, -0.8], 0.25]]) addTube(limbG, t => v3.add(lp(t * 0.97 + 0.01), [off[0] * s, off[1], off[2]]), r);
    // kafa sinirleri
    const origin = [s * 1.1, 161, -0.4];
    const T = [[s * 3.5, 160.5, 9], [s * 1.6, 157, 9.6], [s * 7.6, 160, 0], [s * 5.6, 155, 8], [s * 6, 152, 6], [s * 2.2, 150, 5.5], [s * 4.6, 162, 7.5], [s * 3.4, 163.5, 7], [s * 7, 157, 4], [s * 5, 154, 1.5], [s * 3.1, 152, 3.2], [s * 4, 149, 2]];
    T.forEach((tg, i) => addTube(cranialG, [origin, [lerp(origin[0], tg[0], 0.5), lerp(origin[1], tg[1], 0.5) + 1.2, lerp(origin[2], tg[2], 0.5)], tg], 0.1));
  }
  N.spinalN = mkNode(root, 'spinalN', fin(Geo.merge(spinalG)), { base: [1, 1, 1], vc: 1, emis: [0.25, 0.17, 0.02], rim: 0.9, rimCol: [1, 0.85, 0.4], spec: 0.5 }, { id: 'spinalN' });
  N.limbN = mkNode(root, 'limbN', fin(Geo.merge(limbG)), { base: [1, 1, 1], vc: 1, emis: [0.25, 0.17, 0.02], rim: 0.9, rimCol: [1, 0.85, 0.4], spec: 0.5 }, { id: 'spinalN' });
  N.cranialN = mkNode(root, 'cranialN', fin(Geo.merge(cranialG)), { base: [1, 1, 1], vc: 1, emis: [0.25, 0.17, 0.02], rim: 0.9, rimCol: [1, 0.85, 0.4], spec: 0.5 }, { id: 'cranial' });

  /* organlar */
  const om = (c, e) => ({ base: c, vc: 0, rim: 0.7, rimCol: [1, 0.8, 0.8], spec: 0.8, shin: 50, emis: e || [0, 0, 0] });
  N.heart = mkNode(root, 'heart', fin(Geo.ellipsoid(3.4, 4.3, 3.2, 28, 18, { warp: p => [p[0] + p[1] * 0.18, p[1], p[2]] })), om([0.88, 0.16, 0.22], [0.1, 0.0, 0.0]), { id: 'heart' }); N.heart.pos = [3.2, 127, 3.4]; N.heart.rot = [0, 0, 0.5];
  const lungG = s => fin(Geo.ellipsoid(5.6, 10.5, 5.8, 28, 18, { warp: p => [p[0] - s * Math.max(0, -p[0] * s) * 0.0 + (p[1] > 0 ? 0 : 0), p[1], p[2]] }));
  N.lungL = mkNode(root, 'lungL', lungG(1), Object.assign(om([0.96, 0.62, 0.68]), { alpha: 0.7, fres: 0.25, side: 'twopass' }), { id: 'lungs' }); N.lungL.pos = [9, 128, 0.8];
  N.lungR = mkNode(root, 'lungR', lungG(-1), Object.assign(om([0.96, 0.62, 0.68]), { alpha: 0.7, fres: 0.25, side: 'twopass' }), { id: 'lungs' }); N.lungR.pos = [-9, 128, 0.8];
  N.stomach = mkNode(root, 'stomach', fin(Geo.ellipsoid(4.8, 6.6, 3.8, 28, 18)), om([0.95, 0.52, 0.42], [0.04, 0.01, 0.0]), { id: 'stomach' }); N.stomach.pos = [6.5, 108, 4.4]; N.stomach.rot = [0, 0, 0.8];
  const zz = []; { const pts = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) pts.push([(r % 2 ? 1 : -1) * lerp(-7, 7, k / 5) * (r % 2 ? -1 : 1) * -1, 100 - r * 3.2, 4 + 0.8 * Math.sin(k * 2 + r)]); zz.push(Geo.tube({ path: spline(pts), r: 1.15, nSeg: 90, nRad: 10, color: [0.97, 0.7, 0.55] })); }
  N.gut = mkNode(root, 'gut', fin(Geo.merge(zz)), Object.assign(om([1, 1, 1], [0.03, 0.01, 0]), { vc: 1 }), { id: 'stomach' });
  N.bladder = mkNode(root, 'bladder', fin(Geo.ellipsoid(3.2, 3.2, 3.2, 24, 16)), om([0.98, 0.84, 0.32], [0.05, 0.04, 0.0]), { id: 'bladder' }); N.bladder.pos = [0, 85.5, 5.2];
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = mkNode(root, 'eye' + s, fin(Geo.ellipsoid(1.5, 1.5, 1.5, 20, 14), [0.97, 0.97, 1]), { base: [1, 1, 1], vc: 1, spec: 1, shin: 80, rim: 0.4 }, { id: 'eye' }); e.pos = [s * 3.6, 160.5, 8.2];
    const iris = mkNode(e, 'iris', fin(Geo.ellipsoid(0.85, 0.85, 0.25, 16, 10), [0.2, 0.55, 0.8]), { base: [1, 1, 1], vc: 1, rim: 0.3, spec: 0.8 }, { id: 'eye' }); iris.pos = [0, 0, 1.27];
    const pupil = mkNode(iris, 'pupil', fin(Geo.ellipsoid(0.5, 0.5, 0.2, 14, 10), [0.02, 0.02, 0.03]), { base: [1, 1, 1], vc: 1, rim: 0, spec: 0.3 }, { id: 'eye' }); pupil.pos = [0, 0, 0.12];
    eyes.push(pupil);
  }

  /* otonom sinirler */
  const chainBeads = { sym: [] };
  const sc = [];
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i < 22; i++) { const y = lerp(152, 98, i / 21); pts.push([s * 2.9, y, zc(y) + 1.2]); }
    sc.push(Geo.tube({ path: spline(pts), r: 0.1, nSeg: 60, nRad: 6, color: [1, 0.5, 0.3] }));
    for (const p of pts) sc.push(Geo.ellipsoid(0.5, 0.65, 0.5, 10, 8).tint([1, 0.4, 0.28]).xf(p));
  }
  // sempatik dallar
  const symT = [];
  const heart = [3.2, 127, 3.4];
  for (const s of [-1, 1]) {
    addTube(symG, [[s * 2.9, 140, zc(140) + 1.2], [s * 3, 134, 0], heart], 0.11, 'sym');
    addTube(symG, [[s * 2.9, 134, zc(134) + 1.2], [s * 5, 130, -1], [s * 8.6, 128, 0.8]], 0.11, 'sym');
    addTube(symG, [[s * 2.9, 116, zc(116) + 1.2], [s * 4.6, 112, 0], [s * 5.2, 108, 3.8]], 0.11, 'sym');
    addTube(symG, [[s * 2.9, 108, zc(108) + 1.2], [s * 3, 102, 1], [s * 2, 99, 4]], 0.11, 'sym');
    addTube(symG, [[s * 2.9, 100, zc(100) + 1.2], [s * 2.6, 92, 1], [s * 1.2, 86.6, 4.6]], 0.11, 'sym');
    addTube(symG, [[s * 2.9, 152, zc(152) + 1.2], [s * 6.4, 156, 1], [s * 5, 158.5, 6.2], [s * 3.8, 160.6, 9]], 0.11, 'sym');
  }
  N.sympChain = mkNode(root, 'sympChain', fin(Geo.merge(sc)), { base: [1, 1, 1], vc: 1, emis: [0.2, 0.05, 0.02], rim: 0.9, rimCol: [1, 0.6, 0.4], spec: 0.5 }, { id: 'symp' });
  N.sympN = mkNode(root, 'sympN', fin(Geo.merge(symG)), { base: [1, 1, 1], vc: 1, emis: [0.25, 0.06, 0.02], rim: 0.9, rimCol: [1, 0.6, 0.4], spec: 0.5 }, { id: 'symp' });
  // parasempatik
  for (const s of [-1, 1]) {
    addTube(parG, [[s * 1.3, 156, -1.2], [s * 5.8, 146, 0.4], [s * 5.4, 136, 2.4], [s * 3.8, 129, 3.4], heart], 0.13, 'par');
    addTube(parG, [[s * 5.4, 134, 2.4], [s * 7.4, 130, 1.4], [s * 9, 128.6, 0.9]], 0.11, 'par');
    addTube(parG, [[s * 4.6, 126, 3.2], [s * 4.8, 116, 4.6], [s * 5.4, 110, 5]], 0.13, 'par');
    addTube(parG, [[s * 4.8, 116, 4.8], [s * 2.5, 104, 6], [s * 1, 98, 5.5]], 0.1, 'par');
    addTube(parG, [[s * 0.8, 98, -4.5], [s * 3.6, 92, -1], [s * 3.2, 88, 3.4], [s * 1.2, 86, 5.2]], 0.11, 'par');
    addTube(parG, [[s * 1.1, 161, -0.6], [s * 2.6, 161.2, 3], [s * 3.4, 160.8, 6.4], [s * 3.6, 160.6, 9]], 0.1, 'par');
  }
  N.parN = mkNode(root, 'parN', fin(Geo.merge(parG)), { base: [1, 1, 1], vc: 1, emis: [0.03, 0.2, 0.18], rim: 0.9, rimCol: [0.5, 1, 0.9], spec: 0.5 }, { id: 'para' });

  /* sinyal parçacıkları */
  const somPaths = paths.filter(p => p.kind === 'som'), symPaths = paths.filter(p => p.kind === 'sym'), parPaths = paths.filter(p => p.kind === 'par');
  S.points.push(N.sig = new Points(70)); S.points.push(N.ans = new Points(48));
  const sigs = [...Array(70)].map(() => ({ p: somPaths[Math.floor(rand() * somPaths.length)], t: rand(), v: 0.15 + rand() * 0.2, aff: rand() < 0.5 }));
  const anss = [...Array(48)].map(() => ({ t: rand(), v: 0.18 + rand() * 0.25, i: Math.floor(rand() * 100) }));

  const st = { ans: 'para', hr: 0, ph: { h: 0, l: 0, s: 0, b: 0 }, k: 0, show: { som: true } };
  const update = (dt, time) => {
    tick(root, dt);
    const sym = st.ans === 'sym', k = 1 - Math.exp(-dt * 3); st.k += ((sym ? 1 : 0) - st.k) * k;
    const kk = st.k;
    st.ph.h += dt * TAU * lerp(1.1, 2.7, kk); st.ph.l += dt * TAU * lerp(0.28, 0.95, kk); st.ph.s += dt * TAU * 0.5; st.ph.b += dt * TAU * 0.35;
    const beat = Math.pow(Math.max(0, Math.sin(st.ph.h)), 3);
    const hs = 1 + beat * lerp(0.07, 0.14, kk); N.heart.scl = [hs, hs, hs];
    N.heart.mat.emis = [0.08 + 0.35 * beat, 0.0, 0.0];
    const br = 1 + lerp(0.05, 0.1, kk) * Math.sin(st.ph.l) + 0.04 * kk; N.lungL.scl = N.lungR.scl = [br, br * (1 + 0.03 * Math.sin(st.ph.l)), br];
    const pe = (1 - kk) * 0.09 + 0.01; N.stomach.scl = [1 + pe * Math.sin(st.ph.s * 2), 1 - pe * Math.sin(st.ph.s * 2), 1 + pe * 0.6 * Math.sin(st.ph.s * 2)];
    N.stomach.mat.emis = [0.04 + 0.18 * (1 - kk) * (0.5 + 0.5 * Math.sin(st.ph.s * 2)), 0.01, 0];
    N.gut.mat.emis = [0.03 + 0.15 * (1 - kk) * (0.5 + 0.5 * Math.sin(st.ph.s * 2 + 1)), 0.01, 0];
    const sq = Math.max(0, Math.sin(st.ph.b)) * (1 - kk); const bs = lerp(1.0, 1.18, kk) - 0.25 * sq; N.bladder.scl = [bs, bs, bs];
    N.bladder.mat.emis = [0.05 + 0.3 * sq, 0.04 + 0.2 * sq, 0];
    const pr = lerp(0.7, 1.8, kk); for (const pu of eyes) { const c = pu.scl[0]; const nv = c + (pr - c) * (1 - Math.exp(-dt * 4)); pu.scl = [nv, nv, 1]; }
    // somatik sinyaller
    for (let i = 0; i < sigs.length; i++) {
      const s = sigs[i]; s.t += dt * s.v; if (s.t > 1) { s.t = 0; s.p = somPaths[Math.floor(rand() * somPaths.length)]; s.aff = rand() < 0.5; }
      const u = s.aff ? 1 - s.t : s.t; N.sig.set(i, s.p.f(u), 2.2, s.aff ? [0.4, 0.85, 1, 0.9] : [1, 0.75, 0.3, 0.9]);
    }
    const list = sym ? symPaths : parPaths, col = sym ? [1, 0.45, 0.25, 0.95] : [0.35, 1, 0.85, 0.95];
    for (let i = 0; i < anss.length; i++) {
      const a = anss[i]; a.t += dt * a.v * (sym ? 1.7 : 0.8); if (a.t > 1) { a.t = 0; a.i = Math.floor(rand() * 100); }
      N.ans.set(i, list[a.i % list.length].f(a.t), 2.8, col);
    }
  };
  const pins = [
    { id: 'brain', at: [0, 176, 0], text: 'Beyin', topic: 3 },
    { id: 'cord', at: [3, 118, -6], text: 'Omurilik', topic: 3 },
    { id: 'spinalN', at: [27, 118, 2], text: 'Omurilik sinirleri', topic: 13 },
    { id: 'cranial', at: [-9, 160, 5], text: 'Kafa sinirleri', topic: 13 },
    { id: 'heart', at: [3.2, 133, 5], text: 'Kalp', topic: 14, when: () => true },
    { id: 'lungs', at: [-12, 134, 3], text: 'Akciğer', topic: 14 },
    { id: 'stomach', at: [9, 108, 6], text: 'Mide / bağırsak', topic: 14 },
    { id: 'bladder', at: [0, 83, 7], text: 'Mesane', topic: 14 },
    { id: 'eye', at: [-3.6, 163.5, 10], text: 'Göz bebeği', topic: 14 },
  ];
  return {
    S, N, st, update, pins, bg: [[0.06, 0.14, 0.4], [0.03, 0.07, 0.22], [0.01, 0.02, 0.07]],
    cam: { target: [0, 108, 0], dist: 245, yaw: 0.35, pitch: 0.08 }, camMin: 25, camMax: 520,
    setAns: m => { st.ans = m; }, focus: ids => applyFocus(root, ids, 0.5),
  };
}
