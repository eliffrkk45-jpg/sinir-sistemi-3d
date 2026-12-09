/* ============ Nöron ağı sahnesi (sinyal yayılımı) ============ */
function buildNetScene() {
  const S = new Scene(), root = S.root, rand = rng(21), N = {};
  const nodes = [], K = 44;
  let guard = 0;
  while (nodes.length < K && guard++ < 20000) {
    const p = [(rand() * 2 - 1) * 24, (rand() * 2 - 1) * 12, (rand() * 2 - 1) * 10];
    if ((p[0] / 24) ** 2 + (p[1] / 12) ** 2 + (p[2] / 10) ** 2 > 1) continue;
    if (nodes.some(n => v3.len(v3.sub(n.p, p)) < 5.4)) continue;
    nodes.push({ p, nb: [], last: -9, fl: 0 });
  }
  const edges = [], key = new Set();
  nodes.forEach((n, i) => {
    const near = nodes.map((m, j) => [j, v3.len(v3.sub(m.p, n.p))]).filter(x => x[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 3);
    for (const [j, d] of near) {
      const k = Math.min(i, j) + '-' + Math.max(i, j); if (key.has(k)) continue; key.add(k);
      const a = n.p, b = nodes[j].p, mid = v3.add(v3.lerp(a, b, 0.5), [(rand() - .5) * 3, (rand() - .5) * 3, (rand() - .5) * 3]);
      const e = { a: i, b: j, len: d, f: spline([a, mid, b]) }; edges.push(e);
      n.nb.push({ j, e, fwd: true }); nodes[j].nb.push({ j: i, e, fwd: false });
    }
  });
  const eg = edges.map(e => Geo.tube({ path: e.f, r: t => 0.12 - 0.05 * Math.sin(Math.PI * t), nSeg: 16, nRad: 6, color: [0.55, 0.82, 1], caps: false }));
  N.edges = mkNode(root, 'edges', fin(Geo.merge(eg)), { base: [1, 1, 1], vc: 1, alpha: 0.55, emis: [0.05, 0.16, 0.32], rim: 0.9, rimCol: [0.5, 0.85, 1], fres: 0.3 }, null);
  const sg = Geo.merge([Geo.ellipsoid(0.95, 0.85, 0.9, 22, 14), dendriteTree([0, 0, 0], [[1, 0.4, 0], [-1, 0.6, 0.2], [0.2, -1, 0.4], [-0.4, 0.2, -1], [0.3, 0.8, 0.9]], 1.4, 0.14, 1, rand, [1, 1, 1])]);
  sg.tint([0.75, 0.92, 1]); const somaGeo = sg.finish();
  nodes.forEach((n, i) => {
    n.node = mkNode(root, 'n' + i, somaGeo, { base: [1, 1, 1], vc: 1, emis: [0.05, 0.14, 0.3], rim: 0.9, rimCol: [0.55, 0.9, 1], spec: 0.6, shin: 50 }, { id: 'net' });
    n.node.pos = n.p; n.node.rot = [rand() * 6, rand() * 6, rand() * 6];
  });
  S.points.push(N.sig = new Points(600));
  const st = { auto: true, quiet: 0, sigs: [], time: 0, speed: 1 };
  const fire = (i) => {
    const n = nodes[i]; if (st.time - n.last < 1.1) return; n.last = st.time; n.fl = 1; st.quiet = 0;
    for (const nb of n.nb) st.sigs.push({ nb, from: i, t: 0, dur: nb.e.len / 16 });
  };
  const update = (dt, time) => {
    st.time += dt; st.quiet += dt;
    if (st.auto && st.quiet > 2.6) fire(Math.floor(rand() * nodes.length));
    for (let k = st.sigs.length - 1; k >= 0; k--) {
      const s = st.sigs[k]; s.t += dt / s.dur * st.speed;
      if (s.t >= 1) { st.sigs.splice(k, 1); if (rand() < 0.82) fire(s.nb.j); }
    }
    if (st.sigs.length > 140) st.sigs.splice(0, st.sigs.length - 140);
    for (const n of nodes) {
      n.fl = Math.max(0, n.fl - dt * 1.4); const f = n.fl;
      n.node.mat.emis = [0.05 + 0.95 * f, 0.14 + 0.75 * f, 0.3 + 0.2 * f];
      const s = 1 + 0.25 * f; n.node.scl = [s, s, s];
    }
    let pi = 0; const P = N.sig;
    for (const s of st.sigs) {
      for (let q = 0; q < 4 && pi < P.n; q++) {
        const u = clamp(s.t - q * 0.05, 0, 1), tt = s.nb.fwd ? u : 1 - u;
        P.set(pi++, s.nb.e.f(tt), q ? 0.7 - q * 0.12 : 1.05, [1, 0.85 - q * 0.1, 0.35, q ? 0.7 - q * 0.17 : 1]);
      }
    }
    for (; pi < P.n; pi++) P.hide(pi);
  };
  return {
    S, N, st, nodes, update, fire, pins: [],
    cam: { target: [0, 0, 0], dist: 62, yaw: 0.35, pitch: 0.2 }, camMin: 15, camMax: 120,
    focus: () => { },
  };
}

/* ============ Miyelin yarışı sahnesi ============ */
function buildRaceScene() {
  const S = new Scene(), root = S.root, rand = rng(4), N = {};
  const yA = 4.2, yB = -4.2, x0 = -15, x1 = 16;
  const pA = t => [lerp(x0, x1, t), yA, 0], pB = t => [lerp(x0, x1, t), yB, 0];
  const cA = [1.0, 0.74, 0.3], cB = [0.45, 0.75, 1.0];
  const nm = c => ({ base: c, rim: 0.7, rimCol: c, spec: 0.5, shin: 50, emis: c.map(v => v * 0.12), vc: 0 });
  const neuron = (y, c, tag) => {
    const soma = mkNode(root, 'soma' + tag, fin(Geo.ellipsoid(1.5, 1.35, 1.4, 26, 18), c), nm(c), { id: tag }); soma.pos = [x0 - 1.6, y, 0];
    mkNode(root, 'dend' + tag, fin(dendriteTree([x0 - 1.6, y, 0], [[-1, 0.8, 0.2], [-1, -0.7, -0.3], [-0.2, 1, 0.6], [-0.3, -1, 0.5], [-1, 0.1, -1]], 2.4, 0.2, 2, rand, c)), Object.assign(nm(c), { vc: 1, base: [1, 1, 1] }), { id: tag });
    const tpts = [[x1 + 1.4, y + 1.2, 0.5], [x1 + 1.8, y, -0.6], [x1 + 1.3, y - 1.2, 0.4]];
    return { soma, term: mkNode(root, 'term' + tag, fin(boutons(tpts, [x1, y, 0], 0.42, c)), Object.assign(nm(c), { vc: 1, base: [1, 1, 1] }), { id: tag }) };
  };
  N.A = neuron(yA, cA, 'myelinli'); N.B = neuron(yB, cB, 'miyelinsiz');
  N.axA = mkNode(root, 'axA', fin(Geo.tube({ path: pA, r: 0.22, nSeg: 120, nRad: 10, color: cA }), null), Object.assign(nm(cA), { vc: 1, base: [1, 1, 1], pOn: 1, p: -1, pCol: [1, 0.95, 0.6], pW: 0.03 }), { id: 'myelinli' });
  const segs = 9, my = myelinSegs(pA, 0.22, segs, 0.02, 0.98, [0.98, 0.95, 0.86]);
  N.my = mkNode(root, 'my', fin(my.myelin), { base: [1, 1, 1], alpha: 0.72, fres: 0.4, rim: 0.8, rimCol: [1, 1, 0.9], vc: 1, spec: 0.7, side: 'front' }, { id: 'myelin' });
  N.rv = mkNode(root, 'rv', fin(my.ranvier), { base: [1, 1, 1], alpha: 0.95, vc: 1, emis: [0.1, 0.3, 0.4] }, { id: 'ranvier' });
  const nodesT = [0.02]; for (let i = 0; i < segs - 1; i++) nodesT.push(lerp(0.02, 0.98, (i + 0.93) / segs)); nodesT.push(0.98);
  N.axB = mkNode(root, 'axB', fin(Geo.tube({ path: pB, r: 0.22, nSeg: 120, nRad: 10, color: cB }), null), Object.assign(nm(cB), { vc: 1, base: [1, 1, 1], pOn: 1, p: -1, pCol: [0.75, 0.95, 1], pW: 0.035 }), { id: 'miyelinsiz' });
  S.points.push(N.glow = new Points(40));
  const st = { run: false, t: 0, doneA: -1, doneB: -1, hop: 0.2, slow: 5.6, speed: 1 };
  const play = () => { st.run = true; st.t = 0; st.doneA = st.doneB = -1; };
  const update = (dt, time) => {
    tick(root, dt);
    let pi = 0; const G = N.glow;
    if (st.run) {
      st.t += dt * st.speed; const t = st.t;
      // miyelinsiz: sürekli ve yavaş
      const pb = t / st.slow; N.axB.mat.p = pb <= 1.05 ? pb : -1;
      if (pb <= 1) { const q = pB(pb); G.set(pi++, q, 1.4, [0.7, 0.95, 1, 0.95]); for (let k = 1; k < 6; k++) G.set(pi++, pB(Math.max(0, pb - k * 0.008)), 1 - k * 0.12, [0.6, 0.9, 1, 0.5 - k * 0.07]); }
      else if (st.doneB < 0) st.doneB = t;
      // miyelinli: boğumdan boğuma atlama
      const k = Math.floor(t / st.hop), f = (t / st.hop) - k;
      if (k < nodesT.length - 1) {
        const a = nodesT[k], b = nodesT[k + 1], u = smooth(0, 0.35, f);
        G.set(pi++, pA(lerp(a, b, u)), 1.5, [1, 0.92, 0.5, 1]);
        G.set(pi++, pA(a), 2.6 * (1 - f), [1, 0.85, 0.35, 0.8 * (1 - f)]);
        for (let j = 1; j < 4; j++) G.set(pi++, pA(lerp(a, b, Math.max(0, u - j * 0.12))), 0.9, [1, 0.8, 0.3, 0.5 - j * 0.12]);
        N.axA.mat.p = -1;
      } else { if (st.doneA < 0) st.doneA = t; }
      if (st.doneA >= 0 && st.doneB >= 0 && t > st.doneB + 2.5) st.run = false;
    } else { N.axA.mat.p = -1; N.axB.mat.p = -1; }
    const fA = st.doneA >= 0 ? Math.exp(-(st.t - st.doneA) * 1.5) : 0, fB = st.doneB >= 0 ? Math.exp(-(st.t - st.doneB) * 1.5) : 0;
    N.A.term.mat.emis = [0.12 + 0.9 * fA, 0.09 + 0.7 * fA, 0.03 + 0.2 * fA];
    N.B.term.mat.emis = [0.05 + 0.5 * fB, 0.09 + 0.7 * fB, 0.12 + 0.9 * fB];
    for (; pi < G.n; pi++) G.hide(pi);
  };
  return {
    S, N, st, update, play, pA, pB, x1, yA, yB,
    pins: [
      { id: 'myelin', at: [lerp(x0, x1, 0.3), yA + 1.2, 0], text: 'Miyelin kılıf' },
      { id: 'ranvier', at: [lerp(x0, x1, lerp(0.02, 0.98, 2.93 / 9)), yA - 1.0, 0], text: 'Ranvier boğumu' },
      { id: 'bare', at: [lerp(x0, x1, 0.3), yB - 1.0, 0], text: 'Miyelinsiz akson' },
    ],
    cam: { target: [0.5, 0, 0], dist: 46, yaw: 0.12, pitch: 0.12 }, camMin: 12, camMax: 90, focus: () => { },
  };
}
