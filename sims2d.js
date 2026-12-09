/* ============ 2B simülasyonlar (panel tuvali) ============ */
const C2 = { navy: '#0a2266', deep: '#061542', blue: '#1f5bd8', sky: '#5fc8ff', gold: '#ffc83d', coral: '#ff6b6b', mint: '#4fe3b0', white: '#f4f8ff', pink: '#ff8fb8' };
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function trace2d(ctx, arr, x, y, w, h, col, lw, lo = -1, hi = 1) {
  ctx.beginPath(); arr.forEach((v, i) => { const px = x + i / (arr.length - 1) * w, py = y + h - (clamp(v, lo, hi) - lo) / (hi - lo) * h; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke();
}
const hist = (n, v = 0) => Array(n).fill(v);
const push = (a, v) => { a.push(v); a.shift(); };

/* ---- Göz bebeği refleksi ---- */
const SimPupil = {
  st: { L: 0.35, flash: 0, r: 0.45, lag: [], h: hist(160, 0.45), on: 0 },
  reset() { Object.assign(this.st, { L: 0.35, flash: 0, r: 0.45 }); this.st.h = hist(160, 0.45); },
  step(dt) {
    const s = this.st; s.flash = Math.max(0, s.flash - dt * 0.6);
    const Le = clamp(s.L + s.flash, 0, 1); s.lag.push(Le); if (s.lag.length > 9) s.lag.shift();
    const tgt = lerp(0.68, 0.17, s.lag[0]); const prev = s.r; s.r += (tgt - s.r) * (1 - Math.exp(-dt * (tgt < s.r ? 6 : 2.2)));
    s.on = Math.min(1, s.on * 0.92 + Math.abs(s.r - prev) * 40); push(s.h, s.r);
  },
  draw(ctx, w, h) {
    const s = this.st, Le = clamp(s.L + s.flash, 0, 1);
    const g = ctx.createRadialGradient(w * 0.15, h * 0.1, 10, w * 0.5, h * 0.5, Math.max(w, h));
    g.addColorStop(0, `hsl(48,100%,${lerp(14, 92, Le)}%)`); g.addColorStop(1, `hsl(222,70%,${lerp(8, 45, Le)}%)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // fener ışını
    if (s.flash > 0.02) { ctx.save(); ctx.globalAlpha = s.flash; const bg = ctx.createLinearGradient(0, 0, w * 0.5, h * 0.4); bg.addColorStop(0, 'rgba(255,250,210,1)'); bg.addColorStop(1, 'rgba(255,250,210,0)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.75, h * 0.25); ctx.lineTo(w * 0.35, h * 0.7); ctx.closePath(); ctx.fill(); ctx.restore(); }
    const cx = w / 2, cy = h * 0.44, R = Math.min(w * 0.42, h * 0.3);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(cx - R * 1.55, cy); ctx.quadraticCurveTo(cx, cy - R * 1.5, cx + R * 1.55, cy); ctx.quadraticCurveTo(cx, cy + R * 1.5, cx - R * 1.55, cy); ctx.closePath();
    ctx.fillStyle = '#fbf6f0'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#3a2430'; ctx.stroke(); ctx.clip();
    ctx.strokeStyle = 'rgba(220,70,80,.35)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 1.5, cy + Math.sin(a) * R * 0.8); ctx.quadraticCurveTo(cx + Math.cos(a + 0.3) * R * 1.2, cy + Math.sin(a + 0.4) * R * 0.6, cx + Math.cos(a) * R * 1.05, cy + Math.sin(a) * R * 0.5); ctx.stroke(); }
    const ir = R * 0.82, ig = ctx.createRadialGradient(cx, cy, ir * 0.2, cx, cy, ir);
    ig.addColorStop(0, '#7fd7c4'); ig.addColorStop(0.55, '#2f8fb8'); ig.addColorStop(1, '#173d73');
    ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(cx, cy, ir, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * ir * (s.r + 0.05), cy + Math.sin(a) * ir * (s.r + 0.05)); ctx.lineTo(cx + Math.cos(a + 0.05) * ir * 0.96, cy + Math.sin(a + 0.05) * ir * 0.96); ctx.stroke(); }
    ctx.strokeStyle = '#0d2347'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, ir, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#07080d'; ctx.beginPath(); ctx.arc(cx, cy, ir * s.r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(cx - ir * 0.32, cy - ir * 0.34, ir * 0.13, ir * 0.09, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
    // kirpikler
    ctx.strokeStyle = '#3a2430'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const t = (i + 1) / 10, x = lerp(cx - R * 1.3, cx + R * 1.3, t), y = cy - R * 1.5 * 0.5 * (1 - Math.pow(2 * t - 1, 2)) * 1.0 - 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (t - 0.5) * 18, y - 18 - 6 * Math.sin(t * 3)); ctx.stroke(); }
    // grafik
    const gx = 24, gy = h - 92, gw = w - 48, gh = 64;
    ctx.fillStyle = 'rgba(6,21,66,.55)'; rr(ctx, gx - 10, gy - 12, gw + 20, gh + 24, 16); ctx.fill();
    trace2d(ctx, s.h, gx, gy, gw, gh, C2.sky, 3, 0.1, 0.75);
  },
};

/* ---- Ses yönü ---- */
const SimSound = {
  st: { ang: 0, tgt: 0, src: null, t: 0, hitL: -1, hitR: -1, flL: 0, flR: 0, look: 0 },
  reset() { Object.assign(this.st, { ang: 0, tgt: 0, src: null, t: 0, hitL: -1, hitR: -1 }); },
  click(x, y) { const s = this.st; s.src = [x, y]; s.t = 0; s.hitL = s.hitR = -1; },
  random() { const a = Math.random() * TAU, w = this.w || 400, h = this.h || 400; const R = Math.min(w, h) * 0.38; this.click(w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R); },
  step(dt) {
    const s = this.st; s.flL = Math.max(0, s.flL - dt * 2); s.flR = Math.max(0, s.flR - dt * 2);
    if (s.src) {
      s.t += dt; const v = 230, rad = s.t * v, ears = this.ears();
      const dL = Math.hypot(s.src[0] - ears[0][0], s.src[1] - ears[0][1]), dR = Math.hypot(s.src[0] - ears[1][0], s.src[1] - ears[1][1]);
      if (s.hitL < 0 && rad >= dL) { s.hitL = s.t; s.flL = 1; }
      if (s.hitR < 0 && rad >= dR) { s.hitR = s.t; s.flR = 1; }
      if (s.hitL >= 0 && s.hitR >= 0 && s.look === 0) { s.look = 1; s.tgt = Math.atan2(s.src[1] - this.h / 2, s.src[0] - this.w / 2) + Math.PI / 2; }
      if (s.t > 3.5) { s.src = null; s.look = 0; }
    }
    let d = angd(s.tgt, s.ang); s.ang += d * (1 - Math.exp(-dt * 4));
  },
  ears() { const w = this.w || 400, h = this.h || 400, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.12, a = this.st.ang; return [[cx - Math.cos(a) * R * 1.05, cy - Math.sin(a) * R * 1.05], [cx + Math.cos(a) * R * 1.05, cy + Math.sin(a) * R * 1.05]]; },
  draw(ctx, w, h) {
    this.w = w; this.h = h; const s = this.st, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.12;
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.7); g.addColorStop(0, '#1a4fc4'); g.addColorStop(1, '#071a52'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(140,200,255,.12)'; ctx.lineWidth = 1; for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.arc(cx, cy, R * 1.6 * k, 0, TAU); ctx.stroke(); }
    if (s.src) {
      const rad = s.t * 230;
      for (let k = 0; k < 4; k++) { const r2 = rad - k * 34; if (r2 <= 0) continue; ctx.strokeStyle = `rgba(255,200,61,${clamp(1 - r2 / Math.max(w, h), 0, 1) * (1 - k * 0.22)})`; ctx.lineWidth = 5 - k; ctx.beginPath(); ctx.arc(s.src[0], s.src[1], r2, 0, TAU); ctx.stroke(); }
      // hoparlör
      ctx.save(); ctx.translate(s.src[0], s.src[1]); ctx.fillStyle = C2.gold; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, -18, -12, 14, 24, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(14, -24); ctx.lineTo(14, 24); ctx.lineTo(-4, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    // baş (üstten görünüş)
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(s.ang);
    ctx.fillStyle = 'rgba(0,0,30,.3)'; ctx.beginPath(); ctx.ellipse(6, 10, R * 1.05, R * 1.2, 0, 0, TAU); ctx.fill();
    for (const sg of [-1, 1]) { const fl = sg < 0 ? s.flL : s.flR; ctx.fillStyle = fl > 0.05 ? `rgb(255,${200 - 80 * fl},${120 - 60 * fl})` : '#f2b48f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(sg * R * 1.02, 0, R * 0.22, R * 0.38, 0, 0, TAU); ctx.fill(); ctx.stroke(); if (fl > 0.05) { ctx.strokeStyle = `rgba(255,200,61,${fl})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(sg * R * 1.05, 0, R * (0.5 + 0.5 * (1 - fl)), 0, TAU); ctx.stroke(); } }
    ctx.fillStyle = '#f7c3a0'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, R, R * 1.12, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b3524'; ctx.beginPath(); ctx.ellipse(0, R * 0.18, R * 0.95, R * 0.92, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f0ae88'; ctx.beginPath(); ctx.ellipse(0, -R * 1.12, R * 0.2, R * 0.24, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    // ulaşma zamanı göstergesi
    const bx = 22, by = h - 60, bw = w - 44;
    ctx.fillStyle = 'rgba(6,21,66,.55)'; rr(ctx, bx - 8, by - 14, bw + 16, 52, 14); ctx.fill();
    const mk = (t, col, y) => { if (t < 0) return; const x = bx + clamp(t / 2.2, 0, 1) * bw; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); };
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by + 4); ctx.lineTo(bx + bw, by + 4); ctx.moveTo(bx, by + 22); ctx.lineTo(bx + bw, by + 22); ctx.stroke();
    mk(s.hitL, C2.coral, by + 4); mk(s.hitR, C2.sky, by + 22);
  },
};

/* ---- Denge (ters sarkaç + beyincik denetimi) ---- */
const SimBalance = {
  st: { th: 0.02, w: 0, eyes: true, cb: true, buf: [], fallen: 0, h: hist(200, 0), u: 0, t: 0 },
  reset() { Object.assign(this.st, { th: 0.02, w: 0, fallen: 0, buf: [] }); },
  push() { this.st.w += (Math.random() < 0.5 ? -1 : 1) * 0.9; },
  step(dt) {
    const s = this.st; s.t += dt;
    if (s.fallen > 0) { s.fallen += dt; s.th += (Math.sign(s.th) * 1.45 - s.th) * (1 - Math.exp(-dt * 6)); if (s.fallen > 1.8) this.reset(); push(s.h, s.th); return; }
    const Kp = s.cb ? 26 : 7.5, Kd = s.cb ? 6.5 : 0.8, delay = s.eyes ? 0.07 : 0.15, noise = (s.eyes ? 1.2 : 2.6) * (s.cb ? 1 : 1.8);
    const sub = 4, h = dt / sub;
    for (let i = 0; i < sub; i++) {
      s.buf.push([s.th, s.w]); const n = Math.max(1, Math.round(delay / h)); while (s.buf.length > n) s.buf.shift();
      const [ot, ow] = s.buf[0]; s.u = clamp(-Kp * ot - Kd * ow, -30, 30);
      const acc = 9.8 * Math.sin(s.th) + s.u + (Math.random() * 2 - 1) * noise * 6;
      s.w += acc * h; s.w *= 0.995; s.th += s.w * h;
    }
    if (Math.abs(s.th) > 0.62) s.fallen = 0.001;
    push(s.h, s.th);
  },
  draw(ctx, w, h) {
    const s = this.st, fx = w / 2, fy = h * 0.74, L = Math.min(h * 0.46, w * 0.55);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a6ef0'); g.addColorStop(1, '#0b2a7a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(w * (0.15 + i * 0.2), h * 0.18 + 12 * Math.sin(i * 2), 26 + 10 * (i % 2), 0, TAU); ctx.fill(); }
    // ip/kiriş
    ctx.fillStyle = '#ffc83d'; rr(ctx, w * 0.08, fy, w * 0.84, 12, 6); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(w * 0.08, fy + 12, w * 0.84, 18);
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(s.th);
    const sk = '#f7c3a0', shirt = s.cb ? '#ff6b6b' : '#a37cff', line = '#ffffff';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // duran bacak
    ctx.strokeStyle = '#1b2e6b'; ctx.lineWidth = L * 0.085; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -L * 0.45); ctx.stroke();
    // kalkık bacak
    ctx.beginPath(); ctx.moveTo(0, -L * 0.45); ctx.lineTo(L * 0.16, -L * 0.3); ctx.lineTo(L * 0.05, -L * 0.18); ctx.stroke();
    // gövde
    ctx.fillStyle = shirt; ctx.strokeStyle = line; ctx.lineWidth = 4; rr(ctx, -L * 0.1, -L * 0.82, L * 0.2, L * 0.4, L * 0.07); ctx.fill(); ctx.stroke();
    // kollar (dengeleme)
    const arm = clamp(-s.u * 0.02, -0.9, 0.9) + (s.fallen ? 1.2 : 0);
    ctx.strokeStyle = sk; ctx.lineWidth = L * 0.055;
    for (const sg of [-1, 1]) { const a = sg * (1.35 + 0.25 * Math.sin(s.t * 2)) + arm; ctx.beginPath(); ctx.moveTo(0, -L * 0.74); ctx.lineTo(Math.sin(a) * L * 0.3, -L * 0.74 - Math.cos(a) * L * 0.3 * 0.2); ctx.stroke(); }
    // baş
    ctx.fillStyle = sk; ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -L * 0.94, L * 0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b3524'; ctx.beginPath(); ctx.arc(0, -L * 0.97, L * 0.1, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.fillStyle = '#1b1b2a';
    if (s.eyes) { for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(sg * L * 0.035, -L * 0.94, L * 0.013, 0, TAU); ctx.fill(); } }
    else { ctx.strokeStyle = '#1b1b2a'; ctx.lineWidth = 3; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(sg * L * 0.035, -L * 0.945, L * 0.016, 0.2, Math.PI - 0.2); ctx.stroke(); } }
    ctx.strokeStyle = '#1b1b2a'; ctx.lineWidth = 2.5; ctx.beginPath(); if (s.fallen) ctx.arc(0, -L * 0.89, L * 0.02, 0, TAU); else ctx.arc(0, -L * 0.91, L * 0.03, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.restore();
    if (s.fallen) { ctx.save(); ctx.translate(fx + Math.sign(s.th) * L * 0.8, fy - 20); ctx.fillStyle = C2.gold; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 18 : 40, a = i / 16 * TAU; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    // salınım grafiği
    const gx = 22, gy = h - 70, gw = w - 44, gh = 46;
    ctx.fillStyle = 'rgba(6,21,66,.6)'; rr(ctx, gx - 8, gy - 10, gw + 16, gh + 20, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(gx, gy + gh / 2); ctx.lineTo(gx + gw, gy + gh / 2); ctx.stroke();
    trace2d(ctx, s.h, gx, gy, gw, gh, C2.gold, 3, -0.7, 0.7);
  },
};

/* ---- Solunum (omurilik soğanı + CO2) ---- */
const SimBreath = {
  st: { V: 0.3, ph: 0, co2: 0.35, hold: false, run: false, forced: 0, h: hist(220, 0.3), c: hist(220, 0.35), beat: 0 },
  reset() { Object.assign(this.st, { V: 0.3, ph: 0, co2: 0.35, hold: false, run: false, forced: 0 }); },
  step(dt) {
    const s = this.st; s.forced = Math.max(0, s.forced - dt * 0.7);
    const prod = s.run ? 0.11 : 0.035;
    if (s.hold) { s.co2 += prod * dt * 1.3; if (s.co2 >= 1) { s.hold = false; s.forced = 1; this.onForce && this.onForce(); } }
    else {
      const rate = lerp(0.24, 0.85, smooth(0.3, 0.9, s.co2)) + s.forced * 0.3, depth = lerp(0.42, 1, smooth(0.25, 0.85, s.co2)) + s.forced * 0.2;
      const prev = s.ph; s.ph += dt * rate; if (Math.floor(prev) !== Math.floor(s.ph)) this.onBreath && this.onBreath();
      const tgt = 0.12 + depth * 0.85 * Math.pow(Math.max(0, Math.sin(Math.PI * (s.ph % 1))), 1.4);
      s.V += (tgt - s.V) * (1 - Math.exp(-dt * 8));
      s.co2 += (prod - 0.12 * rate * depth * (s.co2 - 0.15)) * dt * 1.6; s.co2 = clamp(s.co2, 0.15, 1.05);
    }
    push(s.h, s.V); push(s.c, s.co2);
  },
  draw(ctx, w, h) {
    const s = this.st;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b56d6'); g.addColorStop(1, '#0a2266'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const cx = w * 0.42, cy = h * 0.38, S = Math.min(w * 0.5, h * 0.48), k = 0.78 + 0.32 * s.V;
    // soluk borusu
    ctx.strokeStyle = '#ffd9df'; ctx.lineCap = 'round'; ctx.lineWidth = S * 0.07; ctx.beginPath(); ctx.moveTo(cx, cy - S * 0.62); ctx.lineTo(cx, cy - S * 0.2); ctx.stroke();
    for (const sg of [-1, 1]) {
      ctx.save(); ctx.translate(cx + sg * S * 0.08, cy); ctx.scale(k, k);
      ctx.fillStyle = s.forced > 0.05 ? '#ff7f98' : '#ff9fb0'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5 / k;
      ctx.beginPath(); ctx.moveTo(sg * S * 0.05, -S * 0.28); ctx.bezierCurveTo(sg * S * 0.38, -S * 0.42, sg * S * 0.48, S * 0.1, sg * S * 0.42, S * 0.36);
      ctx.bezierCurveTo(sg * S * 0.3, S * 0.46, sg * S * 0.1, S * 0.42, sg * S * 0.06, S * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(160,40,70,.5)'; ctx.lineWidth = 3 / k;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(sg * S * 0.06, -S * 0.15 + i * S * 0.08); ctx.quadraticCurveTo(sg * S * 0.2, -S * 0.1 + i * S * 0.1, sg * S * (0.3 + 0.02 * i), S * (0.02 + i * 0.09)); ctx.stroke(); }
      ctx.restore();
    }
    ctx.strokeStyle = '#ffd9df'; ctx.lineWidth = S * 0.05; ctx.beginPath(); ctx.moveTo(cx, cy - S * 0.22); ctx.lineTo(cx - S * 0.14, cy - S * 0.12); ctx.moveTo(cx, cy - S * 0.22); ctx.lineTo(cx + S * 0.14, cy - S * 0.12); ctx.stroke();
    // diyafram
    const dy = cy + S * 0.5 + (1 - s.V) * -S * 0.08 + s.V * S * 0.06;
    ctx.strokeStyle = '#ffc83d'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx - S * 0.55, dy + 10); ctx.quadraticCurveTo(cx, dy - S * 0.22 * (1 - s.V * 0.7), cx + S * 0.55, dy + 10); ctx.stroke();
    // nefes tutma kilidi
    if (s.hold) { ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(cx, cy - S * 0.75, 22, 0, TAU); ctx.fill(); ctx.fillStyle = '#0a2266'; rr(ctx, cx - 9, cy - S * 0.75 - 2, 18, 13, 3); ctx.fill(); ctx.strokeStyle = '#0a2266'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy - S * 0.75 - 3, 6, Math.PI, 0); ctx.stroke(); }
    // CO2 göstergesi
    const bx = w * 0.84, bt = h * 0.12, bh = h * 0.56, bw = 26;
    ctx.fillStyle = 'rgba(6,21,66,.6)'; rr(ctx, bx - 8, bt - 8, bw + 16, bh + 16, 18); ctx.fill();
    const lv = clamp((s.co2 - 0.15) / 0.9, 0, 1), cg = ctx.createLinearGradient(0, bt + bh, 0, bt); cg.addColorStop(0, '#4fe3b0'); cg.addColorStop(0.6, '#ffc83d'); cg.addColorStop(1, '#ff4d5e');
    ctx.fillStyle = cg; rr(ctx, bx, bt + bh * (1 - lv), bw, bh * lv, 12); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - 12, bt + bh * (1 - 0.94)); ctx.lineTo(bx + bw + 12, bt + bh * (1 - 0.94)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.font = '800 17px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CO₂', bx + bw / 2, bt + bh + 32);
    // dalga grafiği
    const gx = 22, gy = h - 82, gw = w - 44, gh = 54;
    ctx.fillStyle = 'rgba(6,21,66,.6)'; rr(ctx, gx - 8, gy - 10, gw + 16, gh + 20, 14); ctx.fill();
    trace2d(ctx, s.h, gx, gy, gw, gh, C2.pink, 3, 0, 1.1); trace2d(ctx, s.c, gx, gy, gw, gh, 'rgba(255,200,61,.85)', 2, 0, 1.1);
  },
};

/* ---- Hipotalamus termostatı ---- */
const SimThermo = {
  st: { Ta: 22, Tb: 37, on: true, sweat: 0, shiver: 0, flush: 0, t: 0, drops: [] },
  reset() { Object.assign(this.st, { Ta: 22, Tb: 37, on: true, sweat: 0, shiver: 0, flush: 0, drops: [] }); },
  step(dt) {
    const s = this.st; s.t += dt;
    const err = s.Tb - 37;
    const want = s.on ? clamp(err * 3 + (s.Ta - 30) * 0.06, -1, 1) : 0;
    s.sweat += (Math.max(0, want) - s.sweat) * (1 - Math.exp(-dt * 2)); s.shiver += (Math.max(0, -want) - s.shiver) * (1 - Math.exp(-dt * 2)); s.flush = s.sweat;
    const env = (s.Ta - s.Tb) * 0.028 * (1 + s.flush * 0.6 - s.shiver * 0.5), reg = -s.sweat * 0.9 + s.shiver * 0.8;
    s.Tb += (env + reg + (s.on ? -err * 0.05 : 0)) * dt * 1.4; s.Tb = clamp(s.Tb, 30, 43.5);
    if (s.sweat > 0.08 && Math.random() < s.sweat * dt * 14) s.drops.push({ x: Math.random(), y: 0, v: 0 });
    for (const d of s.drops) { d.v += dt * 300; d.y += d.v * dt; } s.drops = s.drops.filter(d => d.y < 400);
  },
  draw(ctx, w, h) {
    const s = this.st, hot = clamp((s.Ta - 22) / 22, 0, 1), cold = clamp((22 - s.Ta) / 26, 0, 1);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgb(${lerp(30, 255, hot * 0.7)},${lerp(90, 140, hot) - cold * 20},${lerp(214, 120, hot) + cold * 30})`); g.addColorStop(1, '#0a2266'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // güneş / kar
    if (hot > 0.02) { ctx.save(); ctx.translate(w * 0.84, h * 0.15); ctx.globalAlpha = hot; ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + s.t * 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); ctx.stroke(); } ctx.restore(); }
    if (cold > 0.02) { ctx.save(); ctx.globalAlpha = cold; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < 14; i++) { const x = (i * 97 + s.t * 20 * (1 + i % 3)) % w, y = (i * 53 + s.t * 40 * (1 + i % 2)) % (h * 0.8); ctx.save(); ctx.translate(x, y); for (let k = 0; k < 3; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke(); } ctx.restore(); } ctx.restore(); }
    // kişi
    const cx = w * 0.55, base = h * 0.8, H = Math.min(h * 0.6, w * 0.8), jit = s.shiver > 0.1 ? (Math.random() - 0.5) * 6 * s.shiver : 0;
    const skin = `rgb(${lerp(247, 255, s.flush)},${lerp(195, 140, s.flush) + s.shiver * 10},${lerp(160, 130, s.flush) + s.shiver * 70})`;
    ctx.save(); ctx.translate(cx + jit, 0);
    ctx.fillStyle = 'rgba(0,0,30,.25)'; ctx.beginPath(); ctx.ellipse(0, base + 4, H * 0.22, 12, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1b2e6b'; ctx.lineCap = 'round'; ctx.lineWidth = H * 0.07; ctx.beginPath(); ctx.moveTo(-H * 0.06, base); ctx.lineTo(-H * 0.05, base - H * 0.36); ctx.moveTo(H * 0.06, base); ctx.lineTo(H * 0.05, base - H * 0.36); ctx.stroke();
    ctx.fillStyle = s.Ta < 12 ? '#2fa3ff' : '#ffc83d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, -H * 0.13, base - H * 0.74, H * 0.26, H * 0.42, H * 0.08); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = H * 0.055; const hug = s.shiver;
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * H * 0.12, base - H * 0.68); ctx.quadraticCurveTo(sg * H * lerp(0.24, 0.06, hug), base - H * 0.5, sg * H * lerp(0.2, -0.06, hug), base - H * lerp(0.36, 0.56, hug)); ctx.stroke(); }
    ctx.fillStyle = skin; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, base - H * 0.86, H * 0.12, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b3524'; ctx.beginPath(); ctx.arc(0, base - H * 0.89, H * 0.12, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.fillStyle = '#1b1b2a'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(sg * H * 0.04, base - H * 0.86, H * 0.014, 0, TAU); ctx.fill(); }
    if (s.flush > 0.2) { ctx.fillStyle = `rgba(255,80,90,${s.flush * 0.5})`; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sg * H * 0.07, base - H * 0.82, H * 0.03, H * 0.018, 0, 0, TAU); ctx.fill(); } }
    ctx.strokeStyle = '#1b1b2a'; ctx.lineWidth = 2.5; ctx.beginPath(); if (s.shiver > 0.3) { ctx.moveTo(-H * 0.035, base - H * 0.8); for (let i = 1; i <= 4; i++) ctx.lineTo(-H * 0.035 + i * H * 0.0175, base - H * 0.8 + (i % 2 ? -4 : 0)); } else ctx.arc(0, base - H * 0.83, H * 0.035, 0.4, Math.PI - 0.4); ctx.stroke();
    // ter damlaları
    ctx.fillStyle = '#9fe8ff'; for (const d of s.drops) { const x = (d.x - 0.5) * H * 0.3, y = base - H * 0.9 + d.y; ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.quadraticCurveTo(x + 6, y, x, y + 5); ctx.quadraticCurveTo(x - 6, y, x, y - 9); ctx.fill(); }
    if (s.shiver > 0.25) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(sg * H * (0.2 + i * 0.04), base - H * (0.6 + i * 0.06)); ctx.lineTo(sg * H * (0.24 + i * 0.04), base - H * (0.62 + i * 0.06)); ctx.stroke(); } }
    ctx.restore();
    // termometre
    const tx = w * 0.13, tt = h * 0.12, th = h * 0.6;
    ctx.fillStyle = '#ffffff'; rr(ctx, tx - 14, tt - 10, 28, th + 20, 14); ctx.fill(); ctx.beginPath(); ctx.arc(tx, tt + th + 18, 24, 0, TAU); ctx.fill();
    const lv = clamp((s.Tb - 32) / 10, 0, 1), col = s.Tb > 38 ? '#ff4d5e' : s.Tb < 36 ? '#2f8cff' : '#ff8a3d';
    ctx.fillStyle = col; rr(ctx, tx - 7, tt + th * (1 - lv), 14, th * lv + 14, 7); ctx.fill(); ctx.beginPath(); ctx.arc(tx, tt + th + 18, 17, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0a2266'; ctx.lineWidth = 2; for (let i = 0; i <= 10; i++) { const y = tt + th * (1 - i / 10); ctx.beginPath(); ctx.moveTo(tx + 8, y); ctx.lineTo(tx + (i === 5 ? 20 : 13), y); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = '800 22px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(s.Tb.toFixed(1).replace('.', ',') + ' °C', tx + 26, tt + th * (1 - lv) + 8);
    ctx.font = '800 20px Nunito, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(Math.round(s.Ta) + ' °C', w - 18, h - 18);
  },
};

/* ---- Otonom göstergeler ---- */
const SimANS = {
  st: { ecg: hist(240, 0), br: hist(240, 0), gut: hist(240, 0), lastH: 0, k: 0 },
  read: null,
  step(dt) {
    if (!this.read) return; const r = this.read(), s = this.st; s.k = r.k;
    const ph = r.ph.h % TAU, x = ph / TAU; let e = 0;
    e += 0.12 * gauss(x - 0.15, 0.04) - 0.15 * gauss(x - 0.3, 0.012) + 1.0 * gauss(x - 0.33, 0.014) - 0.3 * gauss(x - 0.36, 0.014) + 0.25 * gauss(x - 0.6, 0.06);
    push(s.ecg, e); push(s.br, Math.sin(r.ph.l)); push(s.gut, Math.sin(r.ph.s * 2) * (1 - r.k) * 0.9);
  },
  draw(ctx, w, h) {
    const s = this.st, k = s.k;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgb(${lerp(26, 120, k)},${lerp(80, 40, k)},${lerp(200, 120, k)})`); g.addColorStop(1, '#0a2266'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const rows = [['heart', s.ecg, '#ff6b81', -0.4, 1.1], ['lungs', s.br, '#ff9fb0', -1.2, 1.2], ['gut', s.gut, '#ffc83d', -1.2, 1.2]];
    const top = 18, rh = (h - 150) / 3;
    rows.forEach(([ic, arr, col, lo, hi], i) => {
      const y = top + i * rh; ctx.fillStyle = 'rgba(6,21,66,.55)'; rr(ctx, 14, y, w - 28, rh - 12, 18); ctx.fill();
      drawIcon(ctx, ic, 48, y + (rh - 12) / 2, 22, col);
      trace2d(ctx, arr, 84, y + 12, w - 112, rh - 36, col, 3, lo, hi);
    });
    // göz bebeği
    const ey = h - 66, ex = w / 2;
    ctx.fillStyle = '#fbf6f0'; ctx.beginPath(); ctx.ellipse(ex, ey, 74, 40, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#2f8fb8'; ctx.beginPath(); ctx.arc(ex, ey, 34, 0, TAU); ctx.fill();
    ctx.fillStyle = '#07080d'; ctx.beginPath(); ctx.arc(ex, ey, lerp(9, 25, k), 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - 12, ey - 12, 5, 0, TAU); ctx.fill();
  },
};
function drawIcon(ctx, ic, x, y, r, col) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  if (ic === 'heart') { ctx.beginPath(); ctx.moveTo(0, r * 0.8); ctx.bezierCurveTo(-r * 1.4, -r * 0.2, -r * 0.6, -r * 1.2, 0, -r * 0.4); ctx.bezierCurveTo(r * 0.6, -r * 1.2, r * 1.4, -r * 0.2, 0, r * 0.8); ctx.fill(); ctx.stroke(); }
  else if (ic === 'lungs') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.45, r * 0.1, r * 0.4, r * 0.75, s * 0.15, 0, TAU); ctx.fill(); ctx.stroke(); } }
  else { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.9, r * 0.65, 0.5, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
