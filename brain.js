/* ============ Beyin sahnesi ============ */
const CB = { rx: 6.8, ry: 5.0, rz: 8.6 };
const bsAxis = y => [0, y, y > -11.2 ? 0.4 + 0.26 * y : -2.51 + (y + 11.2) * 0.1];

function cerebrumBase(d) {
  const [x, y, z] = d, ax = Math.abs(x);
  const sx = 1 - 0.21 * smooth(0.05, 1.0, z) - 0.06 * smooth(-0.5, -1, z);
  let py = y > 0 ? y * CB.ry : y * CB.ry * (0.70 + 0.34 * gauss(z + 0.02, 0.55) * smooth(0.25, 0.85, ax) + 0.06 * smooth(-0.3, -1, z));
  py *= 1 - 0.12 * smooth(0.3, 1, z);
  return [x * CB.rx * sx, py, z * CB.rz];
}
const sylY = z => -0.14 - 0.30 * z;
const centralZ = y => 0.10 - 0.36 * Math.max(y, -0.1);
function lobeOf(d) {
  const [, y, z] = d;
  if (z < -0.6) return 4;
  if (y < sylY(z) && z < 0.66) return 3;
  return z > centralZ(y) ? 1 : 2;
}
function foldField(d) {
  const w = noise3(d[0] * 1.7 + 3.1, d[1] * 1.7, d[2] * 1.7) * 0.32;
  const q = [d[0] + w, d[1] + noise3(d[0] * 1.9, d[1] * 1.9 + 5, d[2] * 1.9) * 0.28, d[2] + noise3(d[0] * 1.9 + 9, d[1] * 1.9, d[2] * 1.9) * 0.28];
  const n1 = noise3(q[0] * 4.1, q[1] * 4.1, q[2] * 4.1), n2 = noise3(q[0] * 8.3 + 2, q[1] * 8.3, q[2] * 8.3);
  const s1 = Math.exp(-(n1 * n1) / 0.022), s2 = Math.exp(-(n2 * n2) / 0.012) * (1 - s1) * 0.7;
  return { s1, s2, ao: clamp(0.95 * s1 + 0.45 * s2, 0, 1), h: -0.05 * s1 - 0.012 * s2 + 0.02 * (1 - s1) * (1 - s2) };
}
const CORTEX_LIGHT = [0.93, 0.62, 0.59], CORTEX_DARK = [0.56, 0.27, 0.30];
function cerebrumDir(u, v, th0 = 0, span = TAU, vMax = 1) {
  const th = th0 + u * span, ph = v * Math.PI * vMax, s = Math.sin(ph);
  return [s * Math.cos(th), Math.cos(ph), s * Math.sin(th)];
}
/* serebrum yüzeyi: folds=true -> girus/sulkus */
function cerebrumGeo(o = {}) {
  const { folds = true, offset = 0, nu = 230, nv = 150, th0 = 0, span = TAU, vMax = 1, wrap = true } = o;
  const info = new Map();
  const surf = (u, v) => {
    const d = cerebrumDir(u, v, th0, span, vMax);
    let p = cerebrumBase(d), rad = 1;
    rad *= 1 - 0.21 * gauss(d[0], 0.075) * smooth(-0.55, 0.25, d[1]);
    const ax = Math.abs(d[0]);
    const gl = gauss(d[1] - sylY(d[2]), 0.035) * smooth(0.42, 0.7, ax) * smooth(-0.6, -0.4, d[2]) * smooth(0.72, 0.5, d[2]);
    const gc = gauss(d[2] - centralZ(d[1]), 0.03) * smooth(sylY(d[2]) + 0.02, sylY(d[2]) + 0.2, d[1]) * smooth(0.05, 0.2, ax);
    let f = { s1: 0, s2: 0, ao: 0, h: 0 };
    if (folds) {
      f = foldField(d);
      const edge = smooth(0.05, 0.25, ax) * 0.4 + 0.6; // medyan hatta daha yumuşak
      rad *= 1 + f.h * edge - 0.05 * gl - 0.04 * gc;
    }
    const q = [p[0] * rad, p[1] * rad, p[2] * rad];
    if (offset) { // yüzey normali boyunca ötele
      const n = v3.norm([q[0] / (CB.rx * CB.rx), q[1] / (CB.ry * CB.ry), q[2] / (CB.rz * CB.rz)]);
      q[0] += n[0] * offset; q[1] += n[1] * offset; q[2] += n[2] * offset;
    }
    info.set(u * 10000 + v, [f, d, gl, gc]);
    return q;
  };
  return Geo.grid({
    nu, nv, wrapU: wrap, outward: [0, 0.4, 0],
    pos: surf,
    col: (u, v) => {
      const e = info.get(u * 10000 + v); if (!e) return [1, 1, 1, 0];
      const ao = clamp(e[0].ao + e[2] * 0.9 + e[3] * 0.8, 0, 1), c = mix3(CORTEX_LIGHT, CORTEX_DARK, ao);
      const nz = noise3(e[1][0] * 3, e[1][1] * 3, e[1][2] * 3) * 0.04; return [c[0] + nz, c[1] + nz * 0.6, c[2], 0];
    },
    reg: (u, v) => { const e = info.get(u * 10000 + v); return e ? lobeOf(e[1]) : 0; },
  });
}
function shellGeo(offset, o = {}) {
  const th0 = o.th0 ?? 0, span = o.span ?? TAU, vMax = o.vMax ?? 0.84;
  return Geo.grid({
    nu: 110, nv: 60, wrapU: false, outward: [0, 0.4, 0],
    pos: (u, v) => {
      const d = cerebrumDir(u, v, th0, span, vMax), p = cerebrumBase(d), rad = 1 - 0.14 * gauss(d[0], 0.09) * smooth(-0.55, 0.25, d[1]) * (o.groove ?? 0);
      const q = [p[0] * rad, p[1] * rad, p[2] * rad], n = v3.norm([q[0] / (CB.rx * CB.rx), q[1] / (CB.ry * CB.ry), q[2] / (CB.rz * CB.rz)]);
      return [q[0] + n[0] * offset, q[1] + n[1] * offset, q[2] + n[2] * offset];
    },
  });
}
function cerebellumGeo() {
  const rx = 4.6, ry = 2.55, rz = 3.2;
  return Geo.grid({
    nu: 96, nv: 110, wrapU: true, outward: [0, 0, 0],
    pos: (u, v) => {
      const th = u * TAU, ph = v * Math.PI, s = Math.sin(ph);
      let x = s * Math.cos(th), y = Math.cos(ph), z = s * Math.sin(th);
      // ön yüzü düzleştir, üstü yassı
      let k = 1 + 0.045 * (Math.pow(Math.abs(Math.sin(y * 17 + noise3(x * 1.5, y * 1.5, z * 1.5) * 1.6)), 0.55) - 0.7) - 0.05 * gauss(x, 0.07) * smooth(-0.2, -0.9, z);
      if (z > 0.2) k *= 1 - 0.1 * smooth(0.2, 1, z);
      return [x * rx * k, y * ry * k * (y > 0 ? 0.85 : 1), z * rz * k];
    },
    col: (u, v, p) => { const g = Math.abs(Math.sin(p[1] / 2.55 * 17 + noise3(p[0] / 4.6 * 1.5, p[1] / 2.55 * 1.5, p[2] / 3.2 * 1.5) * 1.6)); const c = mix3([0.55, 0.30, 0.30], [0.86, 0.56, 0.52], Math.pow(g, 0.5)); return [c[0], c[1], c[2], 0]; },
  }).xf([0, -5.0, -6.0]);
}
function brainstemPart(y0, y1, rfn, col) {
  return Geo.tube({
    path: t => bsAxis(lerp(y0, y1, t)), r: rfn, nSeg: 40, nRad: 40, ref: [1, 0, 0], caps: false,
    color: (t, a) => col(t, a),
  });
}
function buildBrainParts() {
  const P = {};
  P.cerebrum = cerebrumGeo().finish();
  P.cerebellum = cerebellumGeo().finish();
  P.midbrain = brainstemPart(-0.8, -4.3, (t, a) => {
    const f = Math.max(0, Math.sin(a)), b = Math.max(0, -Math.sin(a)), cx = Math.cos(a);
    let r = lerp(1.78, 1.45, t) + 0.28 * f * f * gauss(cx, 0.75);
    r += 0.5 * b * b * (gauss(t - 0.28, 0.1) + gauss(t - 0.55, 0.1)) * (gauss(cx - 0.5, 0.32) + gauss(cx + 0.5, 0.32));
    return r;
  }, (t, a) => [0.95, 0.74, 0.68]).finish();
  P.pons = brainstemPart(-4.2, -7.6, (t, a) => {
    const env = Math.pow(Math.sin(Math.PI * t), 0.6), f = Math.max(0, Math.sin(a));
    return lerp(1.45, 1.5, t) + 0.55 * env + 0.55 * Math.pow(f, 1.5) * Math.pow(env, 1.3) - 0.25 * env * Math.max(0, -Math.sin(a));
  }, (t, a) => { const f = Math.max(0, Math.sin(a)), s = 1 + 0.07 * Math.sin(t * 70) * f; return [0.97 * s, 0.83 * s, 0.72 * s]; }).finish();
  P.medulla = brainstemPart(-7.5, -11.4, (t, a) => {
    const f = Math.max(0, Math.sin(a)), cx = Math.cos(a);
    return lerp(1.52, 0.98, t) + 0.12 * f * (gauss(cx - 0.3, 0.18) + gauss(cx + 0.3, 0.18)) - 0.11 * gauss(cx, 0.07) * f + 0.2 * gauss(t - 0.3, 0.14) * gauss(Math.abs(cx) - 0.85, 0.25) * 0.8;
  }, (t, a) => [0.93, 0.74, 0.69]).finish();
  P.spinal = Geo.tube({
    path: t => bsAxis(lerp(-11.3, -23, t)), r: (t, a) => 0.66 - 0.04 * t - 0.07 * gauss(Math.sin(a) - 1, 0.25) * 0, nSeg: 60, nRad: 24, ref: [1, 0, 0],
    color: (t, a) => { const g = 1 + 0.04 * Math.sin(t * 150); return [0.96 * g, 0.9 * g, 0.78 * g]; },
  }).finish();
  // talamus
  const th = [];
  for (const s of [-1, 1]) th.push(Geo.ellipsoid(1.1, 1.0, 1.65, 36, 24, { warp: p => [p[0] + (p[0] * s < 0 ? p[0] * 0.15 : 0), p[1] * (1 - 0.15 * Math.max(0, p[2] / 1.65)), p[2]] }).xf([s * 1.35, -0.3, 0.0]));
  th.push(Geo.ellipsoid(0.95, 0.38, 0.45, 20, 12).xf([0, -0.3, 0.15]));
  P.thalamus = Geo.merge(th).tint([0.74, 0.62, 0.82]);
  P.thalamus.col = P.thalamus.col.map((v, i) => i % 4 === 3 ? 0 : v); P.thalamus.finish();
  const hy = [Geo.ellipsoid(0.85, 0.7, 1.05, 28, 18).xf([0, -1.9, 0.95]),
    Geo.tube({ path: t => [0, lerp(-2.4, -3.4, t), lerp(1.1, 1.55, t)], r: 0.13, nSeg: 8, nRad: 10 }),
    Geo.ellipsoid(0.42, 0.34, 0.42, 16, 12).xf([0, -3.62, 1.62]),
    Geo.ellipsoid(0.26, 0.26, 0.26, 12, 10).xf([0.38, -2.65, 0.1]), Geo.ellipsoid(0.26, 0.26, 0.26, 12, 10).xf([-0.38, -2.65, 0.1])];
  P.hypothalamus = Geo.merge(hy).tint([0.93, 0.5, 0.58]); P.hypothalamus.col = P.hypothalamus.col.map((v, i) => i % 4 === 3 ? 0 : v); P.hypothalamus.finish();
  // nasırlı cisim
  const ccPts = [[3.1, 0.55], [3.7, 1.5], [2.5, 2.55], [0.2, 3.0], [-2.0, 2.8], [-3.2, 2.05], [-3.1, 1.2]];
  const ccPath = spline(ccPts.map(([z, y]) => [0, y, z]));
  P.corpus = Geo.tube({
    path: ccPath, nSeg: 50, nRad: 28, ref: [1, 0, 0], caps: true, color: [0.97, 0.95, 0.9],
    r: (t, a) => { const th = 0.3 + 0.35 * (gauss(t - 0.08, 0.12) + 1.25 * gauss(t - 0.95, 0.12)); return Math.hypot(1.05 * Math.cos(a), th * Math.sin(a)); },
  }).finish();
  // beyin üçgeni (fornix)
  const fx = [];
  for (const s of [-1, 1]) fx.push(Geo.tube({ path: spline([[s * 2.2, 0.0, -2.7], [s * 1.5, 1.2, -1.7], [s * 0.6, 1.85, -0.2], [s * 0.4, 1.2, 1.2], [s * 0.5, -0.3, 1.8], [s * 0.45, -1.4, 1.5]]), r: 0.17, nSeg: 40, nRad: 10, color: [0.99, 0.9, 0.55] }));
  P.fornix = Geo.merge(fx); P.fornix.finish();
  // karıncıklar
  const vt = [];
  for (const s of [-1, 1]) {
    vt.push(Geo.tube({ path: spline([[s * 0.55, 1.4, 3.4], [s * 1.2, 2.0, 2.4], [s * 1.6, 2.25, 0.8], [s * 2.1, 1.7, -1.0], [s * 2.5, 0.9, -2.2], [s * 2.7, 0.3, -3.8]]), r: (t) => 0.3 + 0.08 * Math.sin(t * 6), nSeg: 40, nRad: 12 }));
    vt.push(Geo.tube({ path: spline([[s * 2.5, 0.8, -2.2], [s * 3.4, -0.9, -1.3], [s * 3.85, -2.2, 0.0], [s * 3.55, -2.95, 1.2]]), r: 0.24, nSeg: 20, nRad: 10 }));
  }
  vt.push(Geo.ellipsoid(0.2, 1.0, 1.2, 14, 14).xf([0, -0.6, 0.15]));
  vt.push(Geo.tube({ path: t => { const y = lerp(-1.6, -4.5, t); const a = bsAxis(y); return [0, y, a[2] - 0.55]; }, r: 0.11, nSeg: 20, nRad: 8 }));
  vt.push(Geo.ellipsoid(0.78, 0.55, 0.9, 16, 12).xf([0, -6.2, bsAxis(-6.2)[2] - 1.6]));
  vt.push(Geo.tube({ path: t => { const y = lerp(-6.8, -22, t); const a = bsAxis(y); return [0, y, a[2]]; }, r: 0.07, nSeg: 40, nRad: 8 }));
  for (const g of vt) g.tint([0.45, 0.88, 1.0]);
  P.ventricles = Geo.merge(vt).finish();
  const ch = [];
  for (const s of [-1, 1]) ch.push(Geo.ellipsoid(0.2, 0.11, 0.95, 14, 10).xf([s * 1.68, 2.08, 0.2], [0, 0, 0]));
  ch.push(Geo.ellipsoid(0.34, 0.12, 0.3, 10, 8).xf([0, -6.5, bsAxis(-6.5)[2] - 1.6]));
  P.choroid = Geo.merge(ch).tint([0.95, 0.32, 0.38]); P.choroid.col = P.choroid.col.map((v, i) => i % 4 === 3 ? 0 : v); P.choroid.finish();
  // meninksler
  P.pia = cerebrumGeo({ offset: 0.07, nu: 150, nv: 100, th0: 200 * Math.PI / 180, span: 260 * Math.PI / 180, wrap: false, folds: true }).finish();
  P.bosSub = shellGeo(0.36, { th0: 200 * Math.PI / 180, span: 260 * Math.PI / 180, groove: 1 }).finish();
  P.arachnoid = shellGeo(0.6, { th0: 200 * Math.PI / 180, span: 260 * Math.PI / 180, groove: 1 }).finish();
  P.dura = Geo.merge([shellGeo(1.05, { th0: 200 * Math.PI / 180, span: 260 * Math.PI / 180 }), shellGeo(0.9, { th0: 200 * Math.PI / 180, span: 260 * Math.PI / 180 })]).finish();
  P.skull = Geo.merge([shellGeo(2.5, { th0: 200 * Math.PI / 180, span: 260 * Math.PI / 180, vMax: 0.8 }), shellGeo(1.5, { th0: 200 * Math.PI / 180, span: 260 * Math.PI / 180, vMax: 0.8 })]).finish();
  return P;
}
