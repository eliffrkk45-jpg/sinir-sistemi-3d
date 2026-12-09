/* ============ Mini 3D motoru (WebGL1) ============ */
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, w) => Math.exp(-(x * x) / (w * w));
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const noise3 = (() => {
  const p = new Uint8Array(512), r = rng(7), a = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z); return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
  return (x, y, z) => {
    let X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; X &= 255; Y &= 255; Z &= 255;
    const u = fade(x), v = fade(y), w = fade(z);
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return lerp(lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u), lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u), lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  };
})();

/* ---------- mat4 (sütun öncelikli) ---------- */
const m4 = {
  id() { const o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; return o; },
  mul(o, a, b) {
    const t = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      t[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    o.set(t); return o;
  },
  persp(o, fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2); o.fill(0);
    o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
  },
  look(o, e, c, up) {
    const z = v3.norm(v3.sub(e, c)), x = v3.norm(v3.cross(up, z)), y = v3.cross(z, x);
    o[0] = x[0]; o[1] = y[0]; o[2] = z[0]; o[3] = 0; o[4] = x[1]; o[5] = y[1]; o[6] = z[1]; o[7] = 0;
    o[8] = x[2]; o[9] = y[2]; o[10] = z[2]; o[11] = 0;
    o[12] = -v3.dot(x, e); o[13] = -v3.dot(y, e); o[14] = -v3.dot(z, e); o[15] = 1; return o;
  },
  trs(o, p, r, s) {
    const cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
    const R00 = cy * cz + sy * sx * sz, R01 = -cy * sz + sy * sx * cz, R02 = sy * cx;
    const R10 = cx * sz, R11 = cx * cz, R12 = -sx;
    const R20 = -sy * cz + cy * sx * sz, R21 = sy * sz + cy * sx * cz, R22 = cy * cx;
    o[0] = R00 * s[0]; o[1] = R10 * s[0]; o[2] = R20 * s[0]; o[3] = 0;
    o[4] = R01 * s[1]; o[5] = R11 * s[1]; o[6] = R21 * s[1]; o[7] = 0;
    o[8] = R02 * s[2]; o[9] = R12 * s[2]; o[10] = R22 * s[2]; o[11] = 0;
    o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return o;
  },
  inv(o, m) {
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7], a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return null; d = 1 / d;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
    return o;
  },
  pt(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; },
  dir(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]]; },
  normalMat(m) { // ters-devrik 3x3
    const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g), G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
    const det = a * A + b * B + c * C || 1;
    // (M^-1)^T = cofactor/det
    return new Float32Array([A / det, B / det, C / det, D / det, E / det, F / det, G / det, H / det, I / det]);
  },
};

/* ---------- Geometri ---------- */
class Geo {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.reg = []; this.idx = []; }
  add(p, n, c, r) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(c[0], c[1], c[2], c[3] || 0); this.reg.push(r || 0); return this.pos.length / 3 - 1; }
  computeNormals(weld = true) {
    const P = this.pos, n = new Float32Array(P.length);
    for (let i = 0; i < this.idx.length; i += 3) {
      const a = this.idx[i] * 3, b = this.idx[i + 1] * 3, c = this.idx[i + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
    }
    if (weld) {
      const map = new Map(), cnt = P.length / 3;
      for (let i = 0; i < cnt; i++) {
        const key = Math.round(P[i * 3] * 2000) + ',' + Math.round(P[i * 3 + 1] * 2000) + ',' + Math.round(P[i * 3 + 2] * 2000);
        let e = map.get(key); if (!e) { e = [0, 0, 0, []]; map.set(key, e); }
        e[0] += n[i * 3]; e[1] += n[i * 3 + 1]; e[2] += n[i * 3 + 2]; e[3].push(i);
      }
      for (const e of map.values()) for (const i of e[3]) { n[i * 3] = e[0]; n[i * 3 + 1] = e[1]; n[i * 3 + 2] = e[2]; }
    }
    for (let i = 0; i < n.length; i += 3) {
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; this.nor[i] = n[i] / l; this.nor[i + 1] = n[i + 1] / l; this.nor[i + 2] = n[i + 2] / l;
    }
  }
  flip() { for (let i = 0; i < this.idx.length; i += 3) { const t = this.idx[i + 1]; this.idx[i + 1] = this.idx[i + 2]; this.idx[i + 2] = t; } for (let i = 0; i < this.nor.length; i++) this.nor[i] = -this.nor[i]; }
  finish() {
    const n = this.pos.length / 3, v = new Float32Array(n * 11);
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < n; i++) {
      v[i * 11] = this.pos[i * 3]; v[i * 11 + 1] = this.pos[i * 3 + 1]; v[i * 11 + 2] = this.pos[i * 3 + 2];
      v[i * 11 + 3] = this.nor[i * 3]; v[i * 11 + 4] = this.nor[i * 3 + 1]; v[i * 11 + 5] = this.nor[i * 3 + 2];
      v[i * 11 + 6] = this.col[i * 4]; v[i * 11 + 7] = this.col[i * 4 + 1]; v[i * 11 + 8] = this.col[i * 4 + 2]; v[i * 11 + 9] = this.col[i * 4 + 3];
      v[i * 11 + 10] = this.reg[i];
      cx += v[i * 11]; cy += v[i * 11 + 1]; cz += v[i * 11 + 2];
    }
    cx /= n; cy /= n; cz /= n; let r = 0;
    for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(v[i * 11] - cx, v[i * 11 + 1] - cy, v[i * 11 + 2] - cz));
    this.vbo = v; this.ib = n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx);
    this.center = [cx, cy, cz]; this.radius = r; this.count = n;
    this.pos = this.nor = this.col = this.reg = this.idx = null; return this;
  }
  /* ızgara tabanlı yüzey. pos(u,v) -> [x,y,z] */
  static grid(o) {
    const { nu, nv, pos, col, reg, wrapU = false, outward = null } = o;
    const g = new Geo(), W = nu + 1, ctr = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = (wrapU ? (i % nu) : i) / nu, v = j / nv, p = pos(u, v);
      g.add(p, [0, 1, 0], col ? col(u, v, p) : [1, 1, 1, v], reg ? reg(u, v, p) : 0);
      if (typeof outward === 'function') ctr.push(outward(u, v));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      g.idx.push(a, c, b, b, c, d);
    }
    g.computeNormals(true);
    if (outward) {
      let s = 0;
      for (let i = 0; i < g.count_(); i++) {
        const c = typeof outward === 'function' ? ctr[i] : outward;
        s += (g.nor[i * 3] * (g.pos[i * 3] - c[0]) + g.nor[i * 3 + 1] * (g.pos[i * 3 + 1] - c[1]) + g.nor[i * 3 + 2] * (g.pos[i * 3 + 2] - c[2]));
      }
      if (s < 0) g.flip();
    }
    return g;
  }
  count_() { return this.pos.length / 3; }
  static ellipsoid(rx, ry, rz, nu = 32, nv = 20, o = {}) {
    return Geo.grid({
      nu, nv, wrapU: true, outward: [0, 0, 0], col: o.col, reg: o.reg,
      pos: (u, v) => { const th = u * TAU, ph = v * Math.PI, s = Math.sin(ph); let p = [rx * s * Math.cos(th), ry * Math.cos(ph), rz * s * Math.sin(th)]; return o.warp ? o.warp(p, u, v) : p; },
    });
  }
  static tube(o) {
    const { path, nSeg = 40, nRad = 12, color = [1, 1, 1], caps = true } = o;
    const rFn = typeof o.r === 'function' ? o.r : () => o.r;
    const P = [], T = [];
    for (let k = 0; k <= nSeg; k++) P.push(path(k / nSeg));
    let len = 0; for (let k = 1; k <= nSeg; k++) len += v3.len(v3.sub(P[k], P[k - 1]));
    for (let k = 0; k <= nSeg; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(nSeg, k + 1)]; T.push(v3.norm(v3.sub(b, a))); }
    const ref = o.ref || (Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
    let N = v3.norm(v3.sub(ref, v3.mul(T[0], v3.dot(ref, T[0])))); if (v3.len(v3.sub(ref, v3.mul(T[0], v3.dot(ref, T[0])))) < 1e-4) N = [1, 0, 0];
    const Ns = [], Bs = [];
    for (let k = 0; k <= nSeg; k++) {
      if (k > 0) { N = v3.sub(N, v3.mul(T[k], v3.dot(N, T[k]))); N = v3.norm(N); }
      Ns.push(N); Bs.push(v3.cross(T[k], N));
    }
    const r0 = rFn(0.5, 0), e = clamp(r0 / (len || 1), 0.001, 0.45);
    return Geo.grid({
      nu: nRad, nv: nSeg, wrapU: true,
      outward: (u, v) => P[Math.round(v * nSeg)],
      pos: (u, v) => {
        const k = Math.round(v * nSeg), a = u * TAU, r0 = rFn(v, a);
        let f = 1; if (caps) { if (v < e) f = Math.sqrt(Math.max(0, 1 - Math.pow((e - v) / e, 2))); else if (v > 1 - e) f = Math.sqrt(Math.max(0, 1 - Math.pow((v - (1 - e)) / e, 2))); }
        const d = v3.add(v3.mul(Ns[k], Math.cos(a)), v3.mul(Bs[k], Math.sin(a)));
        return v3.add(P[k], v3.mul(d, r0 * f));
      },
      col: (u, v, p) => { const c = typeof color === 'function' ? color(v, u * TAU) : color; return [c[0], c[1], c[2], o.tr ? lerp(o.tr[0], o.tr[1], v) : v]; },
      reg: o.reg ? () => o.reg : null,
    });
  }
  static box(w, h, d, c = [1, 1, 1]) {
    const g = new Geo(), hx = w / 2, hy = h / 2, hz = d / 2;
    const faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    for (const [n, u, v] of faces) {
      const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]], base = g.count_();
      for (const [a, b] of s) { const p = [0, 1, 2].map(i => n[i] * [hx, hy, hz][i] + u[i] * [hx, hy, hz][i] * a + v[i] * [hx, hy, hz][i] * b); g.add(p, n, [c[0], c[1], c[2], 0], 0); }
      g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return g;
  }
  static merge(list) {
    const g = new Geo();
    for (const s of list) {
      const base = g.count_();
      for (let i = 0; i < s.pos.length; i++) { g.pos.push(s.pos[i]); g.nor.push(s.nor[i]); }
      for (let i = 0; i < s.col.length; i++) g.col.push(s.col[i]);
      for (let i = 0; i < s.reg.length; i++) g.reg.push(s.reg[i]);
      for (let i = 0; i < s.idx.length; i++) g.idx.push(s.idx[i] + base);
    }
    return g;
  }
  xf(pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
    const m = m4.trs(m4.id(), pos, rot, typeof scl === 'number' ? [scl, scl, scl] : scl), nm = m4.normalMat(m);
    for (let i = 0; i < this.pos.length; i += 3) {
      const p = m4.pt(m, [this.pos[i], this.pos[i + 1], this.pos[i + 2]]); this.pos[i] = p[0]; this.pos[i + 1] = p[1]; this.pos[i + 2] = p[2];
      const nx = this.nor[i], ny = this.nor[i + 1], nz = this.nor[i + 2];
      const x = nm[0] * nx + nm[3] * ny + nm[6] * nz, y = nm[1] * nx + nm[4] * ny + nm[7] * nz, z = nm[2] * nx + nm[5] * ny + nm[8] * nz, l = Math.hypot(x, y, z) || 1;
      this.nor[i] = x / l; this.nor[i + 1] = y / l; this.nor[i + 2] = z / l;
    }
    return this;
  }
  tint(c) { for (let i = 0; i < this.col.length; i += 4) { this.col[i] = c[0]; this.col[i + 1] = c[1]; this.col[i + 2] = c[2]; } return this; }
  setT(t) { for (let i = 3; i < this.col.length; i += 4) this.col[i] = t; return this; }
  setReg(r) { this.reg.fill(r); return this; }
}
/* Catmull-Rom yolu */
function spline(pts) {
  const n = pts.length - 1;
  return t => {
    t = clamp(t, 0, 1); const f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
    const out = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      out[k] = 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
    }
    return out;
  };
}

/* ---------- Malzeme / Düğüm ---------- */
function Mat(o = {}) {
  return Object.assign({
    base: [1, 1, 1], alpha: 1, emis: [0, 0, 0], rim: 0.35, rimCol: [0.5, 0.8, 1], spec: 0.25, shin: 40, fres: 0, amb: 1,
    hi: 0, hiCol: [1, 0.82, 0.3], dim: 1, vc: 1, tex: 0, texS: 0.18, cut: 0, cap: null, side: 'front', blend: 'alpha', depth: true,
    lobes: 0, hiReg: 0, pOn: 0, p: 0, pW: 0.06, pCol: [1, 0.9, 0.4],
  }, o);
}
class Node {
  constructor(name, geo = null, mat = null) {
    this.name = name; this.geo = geo; this.mat = mat; this.children = []; this.parent = null;
    this.pos = [0, 0, 0]; this.rot = [0, 0, 0]; this.scl = [1, 1, 1];
    this.local = m4.id(); this.world = m4.id(); this.visible = true; this.vis = true; this.layer = 5; this.pick = null; this.pickable = true; this.tg = null;
  }
  add(c) { c.parent = this; this.children.push(c); return c; }
  update(pw) {
    m4.trs(this.local, this.pos, this.rot, this.scl);
    if (pw) m4.mul(this.world, pw, this.local); else this.world.set(this.local);
    this.vis = this.visible && (!this.parent || this.parent.vis);
    for (const c of this.children) c.update(this.world);
  }
  walk(fn) { fn(this); for (const c of this.children) c.walk(fn); }
}

/* ---------- Nokta sistemi (parlak parçacıklar) ---------- */
class Points {
  constructor(n) { this.n = n; this.d = new Float32Array(n * 8); this.visible = true; for (let i = 0; i < n; i++) { this.d[i * 8 + 7] = 0; } }
  set(i, p, size, c) { const d = this.d, o = i * 8; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = size; d[o + 4] = c[0]; d[o + 5] = c[1]; d[o + 6] = c[2]; d[o + 7] = c[3] === undefined ? 1 : c[3]; }
  hide(i) { this.d[i * 8 + 7] = 0; }
}

/* ---------- Kamera ---------- */
class Camera {
  constructor() {
    this.target = [0, 0, 0]; this.dist = 30; this.yaw = 0.6; this.pitch = 0.25; this.fov = 38 * Math.PI / 180;
    this.g = { target: [0, 0, 0], dist: 30, yaw: 0.6, pitch: 0.25 }; this.minD = 6; this.maxD = 90; this.auto = 0; this.snap = false;
    this.shift = 0; this.gshift = 0; this.vs = 0; this.gvs = 0; this.view = m4.id(); this.proj = m4.id(); this.vp = m4.id(); this.ivp = m4.id(); this.eye = [0, 0, 30];
  }
  set(o, instant) { Object.assign(this.g, o); if (o.target) this.g.target = o.target.slice(); if (instant) { this.target = this.g.target.slice(); this.dist = this.g.dist; this.yaw = this.g.yaw; this.pitch = this.g.pitch; } }
  step(dt) {
    const k = 1 - Math.exp(-dt * 4.2);
    for (let i = 0; i < 3; i++) this.target[i] += (this.g.target[i] - this.target[i]) * k;
    this.shift += (this.gshift - this.shift) * k; this.vs += (this.gvs - this.vs) * k; this.dist += (this.g.dist - this.dist) * k; this.yaw += (this.g.yaw - this.yaw) * k; this.pitch += (this.g.pitch - this.pitch) * k;
    if (this.auto) this.g.yaw += this.auto * dt;
  }
  update(aspect) {
    this.pitch = clamp(this.pitch, -1.45, 1.45); this.g.pitch = clamp(this.g.pitch, -1.45, 1.45);
    const cp = Math.cos(this.pitch), t = this.target;
    this.eye = [t[0] + this.dist * cp * Math.sin(this.yaw), t[1] + this.dist * Math.sin(this.pitch), t[2] + this.dist * cp * Math.cos(this.yaw)];
    m4.look(this.view, this.eye, t, [0, 1, 0]);
    m4.persp(this.proj, this.fov, aspect, Math.max(0.5, this.dist * 0.04), this.dist * 8 + 200); this.proj[8] = -this.shift; this.proj[9] = -this.vs;
    m4.mul(this.vp, this.proj, this.view); m4.inv(this.ivp, this.vp);
  }
  basis() { const f = v3.norm(v3.sub(this.target, this.eye)), r = v3.norm(v3.cross(f, [0, 1, 0])), u = v3.cross(r, f); return { f, r, u }; }
  ray(nx, ny) { // ndc
    const a = m4.pt4(this.ivp, [nx, ny, -1, 1]), b = m4.pt4(this.ivp, [nx, ny, 1, 1]);
    return { o: a, d: v3.norm(v3.sub(b, a)) };
  }
  project(p, w, h) {
    const v = this.vp, x = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], y = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], z = v[2] * p[0] + v[6] * p[1] + v[10] * p[2] + v[14], q = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15];
    return { x: (x / q * 0.5 + 0.5) * w, y: (1 - (y / q * 0.5 + 0.5)) * h, z: z / q, w: q };
  }
}
m4.pt4 = (m, p) => { const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12] * p[3], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13] * p[3], z = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14] * p[3], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15] * p[3]; return [x / w, y / w, z / w]; };

/* ---------- Sahne ---------- */
class Scene {
  constructor() { this.root = new Node('root'); this.points = []; this.cutOn = 0; this.clipX = 0; this.time = 0; }
}

/* ---------- Çizici ---------- */
const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;attribute float aR;
uniform mat4 uVP,uM;uniform mat3 uNM;
varying vec3 vN,vW,vO,vNO;varying vec4 vC;varying float vR;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=normalize(uNM*aN);vO=aP;vNO=aN;vC=aC;vR=aR;gl_Position=uVP*w;}`;
const FS = `precision highp float;
varying vec3 vN,vW,vO,vNO;varying vec4 vC;varying float vR;
uniform vec3 uCam,uL1,uL2,uBase,uEmis,uRimCol,uHiCol,uCap,uPCol;
uniform float uYCut,uYOn,uAlpha,uRim,uSpec,uShin,uFres,uAmb,uHi,uDim,uVC,uTex,uTexS,uCut,uClip,uLobes,uHiReg,uPOn,uP,uPW;
uniform sampler2D uT;
vec3 lobeCol(float r){if(r<1.5)return vec3(.25,.5,.95);if(r<2.5)return vec3(.3,.78,.4);if(r<3.5)return vec3(.98,.62,.2);return vec3(.92,.27,.32);}
void main(){
  if(uCut>.5&&vW.x>uClip)discard;
  bool back=!gl_FrontFacing;
  vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);
  vec3 alb=uBase;if(uVC>.5)alb*=vC.rgb;
  if(uTex>.001){vec3 n=abs(normalize(vNO));n=pow(n,vec3(4.));n/=(n.x+n.y+n.z);vec3 q=vO*uTexS;
    vec3 t=texture2D(uT,q.yz).rgb*n.x+texture2D(uT,q.xz+vec2(.37,.11)).rgb*n.y+texture2D(uT,q.xy+vec2(.63,.29)).rgb*n.z;
    float l=dot(t,vec3(.3,.59,.11));alb*=mix(1.,.45+1.25*l,uTex);}
  if(uLobes>.001&&vR>.5)alb=mix(alb,lobeCol(vR)*1.15,.72*uLobes);
  bool cap=false;
  if(back){if(uCut>.5){cap=true;alb=uCap;N=vec3(1.,0.,0.);}else N=-N;}
  float fr=pow(1.-max(dot(N,V),0.),2.6);
  float d1=dot(N,uL1)*.5+.5;d1*=d1;float d2=dot(N,uL2)*.5+.5;d2*=d2;
  vec3 amb=mix(vec3(.20,.18,.26),vec3(.46,.52,.68),N.y*.5+.5)*uAmb;
  vec3 col=alb*(amb+d1*vec3(1.,.96,.9)*.82+d2*vec3(.45,.6,1.)*.32);
  if(!cap){vec3 H=normalize(uL1+V);col+=vec3(1.,.97,.92)*pow(max(dot(N,H),0.),uShin)*uSpec;col+=uRimCol*fr*uRim;}
  col+=uEmis;
  float rm=1.;
  if(uHiReg>.5){rm=step(abs(vR-uHiReg),.5);col*=mix(.42,1.,rm);col+=uHiCol*rm*(.16+.5*fr);}
  col+=uHiCol*uHi*(.18+.85*fr);col*=1.+uHi*.22;
  float a=uAlpha+fr*uFres;
  if(uPOn>.5){float d=uP-vC.a;float g=d<0.?exp(-d*d/(uPW*uPW)):exp(-d/(uPW*2.6));g*=step(-uPW*3.,d)*step(d,.55);col+=uPCol*g*1.5;a=max(a,g*.92);}
  if(uYOn>.5&&vW.y<uYCut){float l=dot(col,vec3(.3,.59,.11));col=mix(col,vec3(l*.5,l*.55,l*.7),.86);}
  col*=(.42+.58*uDim);a*=(.18+.82*uDim);
  if(a<.004)discard;
  gl_FragColor=vec4(col,clamp(a,0.,1.));
}`;
const PVS = `attribute vec3 aP;attribute float aS;attribute vec4 aC;uniform mat4 uVP;uniform float uPx;varying vec4 vC;
void main(){gl_Position=uVP*vec4(aP,1.);gl_PointSize=max(1.,aS*uPx/gl_Position.w);vC=aC;}`;
const PFS = `precision mediump float;varying vec4 vC;
void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);a=a*a;gl_FragColor=vec4(vC.rgb,vC.a*a);}`;
const BVS = `attribute vec2 aP;varying vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,.9999,1.);}`;
const BFS = `precision mediump float;varying vec2 vU;uniform vec2 uRes;uniform float uT;uniform vec3 uA,uB,uC;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=vU-vec2(.5,.56);p.x*=uRes.x/uRes.y;float r=length(p);
  vec3 c=mix(uA,uB,smoothstep(0.,.62,r));c=mix(c,uC,smoothstep(.45,1.1,r));
  float g=.5+.5*sin(vU.y*uRes.y*.55);c+=vec3(.012,.03,.05)*g*.35;
  vec2 q=vU*vec2(uRes.x/uRes.y,1.)*14.;vec2 f=fract(q)-.5;float dots=smoothstep(.06,.0,length(f))*.07;c+=vec3(.35,.7,1.)*dots*smoothstep(1.1,.1,r);
  for(int i=0;i<6;i++){float fi=float(i);vec2 bp=vec2(.15+.14*fi+.05*sin(uT*.07+fi),.2+.6*fract(fi*.37+uT*.004));bp.x*=uRes.x/uRes.y;vec2 pp=vU*vec2(uRes.x/uRes.y,1.);c+=vec3(.25,.55,1.)*.05*smoothstep(.13,.0,length(pp-bp));}
  c+=(h(vU*uRes+uT)-.5)/255.;gl_FragColor=vec4(c,1.);}`;

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl');
    if (!gl) throw new Error('WebGL yok');
    gl.getExtension('OES_element_index_uint');
    this.prog = this.link(VS, FS); this.pprog = this.link(PVS, PFS); this.bprog = this.link(BVS, BFS);
    this.U = {}; this.uniforms(this.prog, ['uVP', 'uM', 'uNM', 'uCam', 'uL1', 'uL2', 'uBase', 'uEmis', 'uRimCol', 'uHiCol', 'uCap', 'uPCol', 'uAlpha', 'uRim', 'uSpec', 'uShin', 'uFres', 'uAmb', 'uHi', 'uDim', 'uVC', 'uTex', 'uTexS', 'uCut', 'uClip', 'uLobes', 'uHiReg', 'uPOn', 'uP', 'uPW', 'uT', 'uYCut', 'uYOn'], this.U);
    this.PU = {}; this.uniforms(this.pprog, ['uVP', 'uPx'], this.PU);
    this.BU = {}; this.uniforms(this.bprog, ['uRes', 'uT', 'uA', 'uB', 'uC'], this.BU);
    this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 200, 200, 255]));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2); this.w = 1; this.h = 1; this.stats = { draws: 0 };
  }
  loadTexture(url) {
    const gl = this.gl, img = new Image();
    img.onload = () => {
      try {
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
        this.texReady = true;
      } catch (e) { console.warn('doku yüklenemedi', e); }
    };
    img.src = url;
  }
  shader(type, src) { const gl = this.gl, s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  link(vs, fs) {
    const gl = this.gl, p = gl.createProgram(); gl.attachShader(p, this.shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, this.shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p;
  }
  uniforms(p, names, out) { for (const n of names) out[n] = this.gl.getUniformLocation(p, n); }
  resize() {
    const c = this.canvas, w = Math.max(1, Math.floor(c.clientWidth * this.dpr)), h = Math.max(1, Math.floor(c.clientHeight * this.dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.w = w; this.h = h; return w / h;
  }
  upload(g) {
    const gl = this.gl; g.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bufferData(gl.ARRAY_BUFFER, g.vbo, gl.STATIC_DRAW);
    g.ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.ib, gl.STATIC_DRAW);
    g.itype = g.ib instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; g.icount = g.ib.length;
  }
  render(scene, cam, bg) {
    const gl = this.gl, aspect = this.resize(); cam.update(aspect);
    gl.viewport(0, 0, this.w, this.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // arka plan
    gl.useProgram(this.bprog); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    const bl = gl.getAttribLocation(this.bprog, 'aP'); gl.enableVertexAttribArray(bl); gl.vertexAttribPointer(bl, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(this.BU.uRes, this.w, this.h); gl.uniform1f(this.BU.uT, scene.time % 1000);
    gl.uniform3fv(this.BU.uA, bg[0]); gl.uniform3fv(this.BU.uB, bg[1]); gl.uniform3fv(this.BU.uC, bg[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(bl);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    // düğümleri topla
    scene.root.update(null);
    const op = [], tr = [];
    scene.root.walk(n => {
      if (!n.geo || !n.vis || !n.mat) return;
      const m = n.mat; if (m.alpha * (0.18 + 0.82 * m.dim) < 0.004 && !m.pOn) return;
      if (!n.geo.vb) this.upload(n.geo);
      (m.alpha >= 0.999 && m.fres === 0 && m.blend === 'alpha' ? op : tr).push(n);
    });
    const c = m4.pt(m4.id(), [0, 0, 0]); void c;
    const fw = v3.norm(v3.sub(cam.target, cam.eye));
    for (const n of tr) { const gc = m4.pt(n.world, n.geo.center); n._d = v3.dot(v3.sub(gc, cam.eye), fw); }
    tr.sort((a, b) => (a.layer - b.layer) || (b._d - a._d));
    gl.useProgram(this.prog);
    const U = this.U, bs = cam.basis();
    const l1 = v3.norm(v3.add(v3.add(v3.mul(bs.r, -0.5), v3.mul(bs.u, 0.8)), v3.mul(bs.f, -0.6)));
    const l2 = v3.norm(v3.add(v3.add(v3.mul(bs.r, 0.8), v3.mul(bs.u, -0.25)), v3.mul(bs.f, -0.3)));
    gl.uniformMatrix4fv(U.uVP, false, cam.vp); gl.uniform3fv(U.uCam, cam.eye); gl.uniform3fv(U.uL1, l1); gl.uniform3fv(U.uL2, l2); gl.uniform1f(U.uYCut, scene.yCut || 0); gl.uniform1f(U.uYOn, scene.yOn || 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(U.uT, 0);
    const locs = this.attr || (this.attr = { aP: gl.getAttribLocation(this.prog, 'aP'), aN: gl.getAttribLocation(this.prog, 'aN'), aC: gl.getAttribLocation(this.prog, 'aC'), aR: gl.getAttribLocation(this.prog, 'aR') });
    for (const k in locs) gl.enableVertexAttribArray(locs[k]);
    this.stats.draws = 0;
    const draw = (n, side, blend) => {
      const g = n.geo, m = n.mat;
      gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ibuf);
      gl.vertexAttribPointer(locs.aP, 3, gl.FLOAT, false, 44, 0); gl.vertexAttribPointer(locs.aN, 3, gl.FLOAT, false, 44, 12);
      gl.vertexAttribPointer(locs.aC, 4, gl.FLOAT, false, 44, 24); gl.vertexAttribPointer(locs.aR, 1, gl.FLOAT, false, 44, 40);
      gl.uniformMatrix4fv(U.uM, false, n.world); gl.uniformMatrix3fv(U.uNM, false, m4.normalMat(n.world));
      const cut = (m.cut && scene.cutOn) ? 1 : 0;
      const cap = m.cap || [lerp(m.base[0], 1, .55), lerp(m.base[1], 1, .5), lerp(m.base[2], 1, .45)];
      gl.uniform3fv(U.uBase, m.base); gl.uniform3fv(U.uEmis, m.emis); gl.uniform3fv(U.uRimCol, m.rimCol); gl.uniform3fv(U.uHiCol, m.hiCol); gl.uniform3fv(U.uCap, cap); gl.uniform3fv(U.uPCol, m.pCol);
      gl.uniform1f(U.uAlpha, m.alpha); gl.uniform1f(U.uRim, m.rim); gl.uniform1f(U.uSpec, m.spec); gl.uniform1f(U.uShin, m.shin); gl.uniform1f(U.uFres, m.fres);
      gl.uniform1f(U.uAmb, m.amb); gl.uniform1f(U.uHi, m.hi); gl.uniform1f(U.uDim, m.dim); gl.uniform1f(U.uVC, m.vc); gl.uniform1f(U.uTex, m.tex * (this.texReady ? 1 : 0)); gl.uniform1f(U.uTexS, m.texS);
      gl.uniform1f(U.uCut, cut); gl.uniform1f(U.uClip, scene.clipX); gl.uniform1f(U.uLobes, m.lobes); gl.uniform1f(U.uHiReg, m.hiReg);
      gl.uniform1f(U.uPOn, m.pOn); gl.uniform1f(U.uP, m.p); gl.uniform1f(U.uPW, m.pW);
      if (side === 'double' || cut) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(side === 'front-only' ? gl.BACK : (side === 'back-only' ? gl.FRONT : gl.BACK)); }
      gl.depthMask(blend ? !!m.depth && m.alpha >= 0.999 : true);
      gl.drawElements(gl.TRIANGLES, g.icount, g.itype, 0); this.stats.draws++;
    };
    gl.disable(gl.BLEND);
    for (const n of op) draw(n, 'front-only', false);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const n of tr) {
      const m = n.mat; gl.depthMask(false);
      if (m.blend === 'add') gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (m.side === 'twopass') { draw(n, 'back-only', true); draw(n, 'front-only', true); } else draw(n, m.side === 'double' ? 'double' : 'front-only', true);
    }
    for (const k in locs) gl.disableVertexAttribArray(locs[k]);
    // noktalar
    gl.useProgram(this.pprog); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(this.PU.uVP, false, cam.vp); gl.uniform1f(this.PU.uPx, this.h / (2 * Math.tan(cam.fov / 2)));
    const pl = { p: gl.getAttribLocation(this.pprog, 'aP'), s: gl.getAttribLocation(this.pprog, 'aS'), c: gl.getAttribLocation(this.pprog, 'aC') };
    for (const P of scene.points) {
      if (!P.visible) continue;
      if (P.noDepth) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST);
      if (!P.buf) P.buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, P.buf); gl.bufferData(gl.ARRAY_BUFFER, P.d, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(pl.p); gl.enableVertexAttribArray(pl.s); gl.enableVertexAttribArray(pl.c);
      gl.vertexAttribPointer(pl.p, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(pl.s, 1, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(pl.c, 4, gl.FLOAT, false, 32, 16);
      gl.drawArrays(gl.POINTS, 0, P.n);
      gl.disableVertexAttribArray(pl.p); gl.disableVertexAttribArray(pl.s); gl.disableVertexAttribArray(pl.c);
    }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
  }
}

/* ---------- Işın izleme (CPU) ---------- */
function rayTri(o, d, a, b, c) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-9) return null;
  const inv = 1 / det, t0 = [o[0] - a[0], o[1] - a[1], o[2] - a[2]];
  const u = (t0[0] * p[0] + t0[1] * p[1] + t0[2] * p[2]) * inv; if (u < 0 || u > 1) return null;
  const q = [t0[1] * e1[2] - t0[2] * e1[1], t0[2] * e1[0] - t0[0] * e1[2], t0[0] * e1[1] - t0[1] * e1[0]];
  const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) * inv; if (v < 0 || u + v > 1) return null;
  const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * inv; return t > 1e-4 ? { t, u, v } : null;
}
function pickScene(scene, ray) {
  let best = null; const inv = new Float32Array(16);
  scene.root.walk(n => {
    if (!n.geo || !n.vis || !n.pick || !n.pickable || !n.geo.vbo) return;
    if (n.mat && (n.mat.alpha * (0.18 + 0.82 * n.mat.dim)) < 0.05) return;
    // sınır küresi
    const c = m4.pt(n.world, n.geo.center), sx = Math.max(Math.hypot(n.world[0], n.world[1], n.world[2]), Math.hypot(n.world[4], n.world[5], n.world[6]), Math.hypot(n.world[8], n.world[9], n.world[10]));
    const rr = n.geo.radius * sx, oc = v3.sub(ray.o, c), bb = v3.dot(oc, ray.d), cc = v3.dot(oc, oc) - rr * rr;
    if (bb * bb - cc < 0) return;
    if (!m4.inv(inv, n.world)) return;
    const lo = m4.pt(inv, ray.o), ld = m4.dir(inv, ray.d), v = n.geo.vbo, ib = n.geo.ib;
    let bt = Infinity, bu = 0, bv = 0, bi = -1;
    for (let i = 0; i < ib.length; i += 3) {
      const a = ib[i] * 11, b = ib[i + 1] * 11, cI = ib[i + 2] * 11;
      const h = rayTri(lo, ld, [v[a], v[a + 1], v[a + 2]], [v[b], v[b + 1], v[b + 2]], [v[cI], v[cI + 1], v[cI + 2]]);
      if (h && h.t < bt) {
        const wp = m4.pt(n.world, [lo[0] + ld[0] * h.t, lo[1] + ld[1] * h.t, lo[2] + ld[2] * h.t]);
        if (n.mat && n.mat.cut && scene.cutOn && wp[0] > scene.clipX) continue;
        bt = h.t; bu = h.u; bv = h.v; bi = i;
      }
    }
    if (bi < 0) return;
    const wp = m4.pt(n.world, [lo[0] + ld[0] * bt, lo[1] + ld[1] * bt, lo[2] + ld[2] * bt]), dist = v3.len(v3.sub(wp, ray.o));
    if (!best || dist < best.dist) {
      const w0 = 1 - bu - bv, ids = [ib[bi], ib[bi + 1], ib[bi + 2]], ws = [w0, bu, bv]; let k = 0; for (let q = 1; q < 3; q++) if (ws[q] > ws[k]) k = q;
      best = { node: n, dist, point: wp, region: Math.round(v[ids[k] * 11 + 10]) };
    }
  });
  return best;
}
