/* ============ Uygulama: arayüz, etkileşim, durum ============ */
const $ = id => document.getElementById(id);
const canvas = $('gl');
let R;
try { R = new Renderer(canvas); } catch (e) { $('nogl').hidden = false; throw e; }
R.loadTexture('img/cortex.jpg');
const PARTS = buildBrainParts();
const BR = buildBrainScene(PARTS), NU = buildNeuronScene(), BO = buildBodyScene(PARTS);
const SC = { brain: BR, neuron: NU, body: BO };
const cam = new Camera();
const app = { key: 'brain', sc: BR, topic: null, part: null, labels: true, pins: true, auto: true, hoverId: null, started: false };
const esc = s => s;

/* ---------- sahne değiştirme ---------- */
function setScene(key, instant) {
  if (app.key === key && !instant) return;
  app.key = key; app.sc = SC[key]; cam.minD = app.sc.camMin; cam.maxD = app.sc.camMax;
  document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.s === key));
  document.querySelectorAll('.tg').forEach(g => g.hidden = g.dataset.s !== key);
  buildPins(); const v = $('veil'); v.classList.add('on'); setTimeout(() => v.classList.remove('on'), 260);
  cam.set(Object.assign({}, app.sc.cam, { dist: app.sc.cam.dist * 1.5 }), true); cam.set(app.sc.cam);
  refreshTools();
}

/* ---------- iğneler ---------- */
let pinEls = [];
function buildPins() {
  const box = $('pins'); box.innerHTML = ''; pinEls = [];
  for (const p of app.sc.pins) {
    const b = document.createElement('button'); b.className = 'pin'; b.type = 'button'; b.dataset.n = p.topic; b.setAttribute('aria-label', p.text);
    b.innerHTML = `<i>${p.topic}</i><span>${p.text}</span>`;
    b.addEventListener('click', () => { selectTopic(p.topic, p.part || (HITMAP[app.key][p.id] || [])[1]); });
    b.addEventListener('pointerenter', () => { app.hoverId = p.id; setHover(); }); b.addEventListener('pointerleave', () => { app.hoverId = null; setHover(); });
    box.appendChild(b); pinEls.push([p, b]);
  }
}
function updatePins() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  for (const [p, el] of pinEls) {
    let vis = app.pins && app.started;
    if (vis && p.when && !p.when()) vis = false;
    if (vis && p.kind === 'inside') vis = !!(BR.st.cut || BR.st.xray);
    if (vis && p.kind === 'surf') { const d = v3.sub(cam.eye, p.at); vis = v3.dot(d, p.n) > 0.15 * v3.len(d); }
    if (vis && app.key === 'brain' && BR.st.mening && p.kind === 'surf') vis = false;
    const q = cam.project(p.at, w, h); if (q.w <= 0) vis = false;
    el.style.opacity = vis ? (app.topic ? 0.55 : 1) : 0; el.style.pointerEvents = vis ? 'auto' : 'none';
    el.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%)`;
    el.classList.toggle('lbl', app.labels);
  }
}

/* ---------- vurgu ---------- */
function curIds() {
  if (!app.topic) return [];
  const T = app.topic, P = T.parts.find(p => p.key === app.part);
  if (app.subIds) return app.subIds;
  if (P) return P.ids;
  return T.focus || [];
}
function setHover() {
  const sc = app.sc, ids = curIds();
  sc.focus(ids);
  if (app.hoverId) {
    const id = app.hoverId;
    if (app.key === 'brain' && LOBEIDX[id]) BR.hover(LOBEIDX[id]);
    else {
      BR.hover(0);
      sc.S.root.walk(n => { if (n.pick && n.mat && (n.pick.id === id) && !(ids.length && ids.includes(id))) { n.tg = n.tg || {}; n.tg.hi = Math.max(n.tg.hi || 0, 0.32); n.tg.dim = 1; } });
    }
  } else if (app.key === 'brain') BR.hover(0);
}
const LOBEIDX = { frontal: 1, parietal: 2, temporal: 3, occipital: 4 };

/* ---------- konu seçimi ve kart ---------- */
function selectTopic(n, partKey) {
  const T = TOPICS.find(t => t.n === n); if (!T) return;
  const changedTopic = app.topic !== T;
  app.topic = T; app.subIds = null;
  setScene(T.scene);
  if (changedTopic || !partKey) {
    if (T.scene === 'brain') { BR.set({ cut: T.view.cut || 0, xray: T.view.xray || 0, lobes: T.view.lobes || 0, mening: T.view.mening || 0, flow: T.view.flow || 0 }); }
    if (T.scene === 'neuron' && T.view.mode) NU.setMode(T.view.mode);
    if (T.scene === 'body') BO.setAns(T.n === 14 ? BO.st.ans : 'para');
    cam.set(T.cam);
  }
  app.part = partKey && T.parts.some(p => p.key === partKey) ? partKey : (T.n === 7 || !T.parts.length ? null : T.parts[0].key);
  const P = T.parts.find(p => p.key === app.part);
  if (P && P.mode && T.scene === 'neuron') NU.setMode(P.mode);
  if (P && P.ans) BO.setAns(P.ans);
  if (T.n === 7 && !partKey) app.part = null;
  renderCard(); setHover(); refreshTools(); updateDock();
  $('card').classList.add('open'); $('hint').classList.add('gone');
}
function closeCard() {
  app.topic = null; app.part = null; app.subIds = null; $('card').classList.remove('open');
  BR.set({ cut: BR.st.cut, mening: 0, flow: 0, lobes: 0 }); setHover(); updateDock(); refreshTools();
}
function updateDock() { document.querySelectorAll('#dock button').forEach(b => b.classList.toggle('on', app.topic && +b.dataset.n === app.topic.n)); }
function renderCard() {
  const T = app.topic, P = T.parts.find(p => p.key === app.part), c = $('cardBody');
  const chips = T.parts.length > 1 ? `<div class="chips" role="tablist">${T.parts.map(p => `<button class="chip${p.key === app.part ? ' on' : ''}" role="tab" aria-selected="${p.key === app.part}" data-k="${p.key}" style="--c:${p.color}">${p.label}</button>`).join('')}</div>` : '';
  let body = '';
  if (P) {
    for (const b of P.blocks || []) body += `<section><h4>${b.h}</h4>${b.ol ? '<ol>' + b.ol.map(x => `<li>${x}</li>`).join('') + '</ol>' : '<ul>' + b.t.map(x => `<li>${x}</li>`).join('') + '</ul>'}</section>`;
    if (P.subs) body += `<section><h4>Kısımları <small>(üzerine gel)</small></h4><div class="subs">${P.subs.map((s, i) => `<div class="sub" tabindex="0" data-i="${i}"><b>${s.label}</b><span>${s.text}</span></div>`).join('')}</div></section>`;
    if (P.table && T.table) body += `<section><h4>Karşılaştırma</h4><div class="tbl"><table>${T.table.map((r, i) => `<tr>${r.map(x => i ? `<td>${x}</td>` : `<th>${x}</th>`).join('')}</tr>`).join('')}</table></div></section>`;
  } else body = '<p class="mut">Bir loba ya da konuya dokunarak bilgi kartını aç.</p>';
  const acts = (T.actions || []).map(a => `<button class="act" data-a="${a.a}">${a.l}</button>`).join('');
  const img = T.img ? `<figure class="thumb"><img src="${T.img[0]}" alt="${T.img[1]}"><figcaption>${T.img[1]}</figcaption></figure>` : '';
  c.innerHTML = `<header><span class="badge">${T.n}</span><div><h2>${T.name}</h2><p>${T.short}</p></div><button class="x" id="cardX" aria-label="Kartı kapat">✕</button></header>${img}${chips}<div class="cbody">${body}</div>${acts ? `<div class="acts">${acts}</div>` : ''}
  <footer><button class="nav" data-d="-1">← Önceki</button><button class="nav" data-d="1">Sonraki →</button></footer>`;
  c.scrollTop = 0; c.querySelector('.cbody').scrollTop = 0;
  const P2 = P;
  c.querySelectorAll('.sub').forEach(el => {
    const s = P2.subs[+el.dataset.i];
    const on = () => { app.subIds = s.ids; setHover(); }, off = () => { app.subIds = null; setHover(); };
    el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off); el.addEventListener('focus', on); el.addEventListener('blur', off);
  });
  refreshActs();
}
function refreshActs() { document.querySelectorAll('#card .act').forEach(b => { const a = b.dataset.a; let on = false; if (a === 'flow') on = !!BR.st.flow; if (a === 'slow') on = NU.st.speed < 1; if (a.startsWith('ans:')) on = BO.st.ans === a.slice(4); b.classList.toggle('on', on); }); }

$('card').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'cardX') return closeCard();
  if (t.classList.contains('chip')) return selectTopic(app.topic.n, t.dataset.k);
  if (t.classList.contains('nav')) return step(+t.dataset.d);
  if (t.classList.contains('act')) { runAct(t.dataset.a); }
});
function runAct(a) {
  if (a === 'play') { NU.play(); }
  else if (a === 'slow') { NU.st.speed = NU.st.speed < 1 ? 1 : 0.45; }
  else if (a === 'flow') { BR.set({ flow: BR.st.flow ? 0 : 1 }); }
  else if (a.startsWith('ans:')) { BO.setAns(a.slice(4)); }
  refreshActs(); refreshTools();
}
function step(d) { const n = app.topic ? app.topic.n : (d > 0 ? 0 : 15); selectTopic(((n - 1 + d + 14) % 14) + 1); }

/* ---------- araç çubuğu ---------- */
const TOOLS = {
  brain: [['cut', 'Kesit', 'Beyni ortadan keser'], ['xray', 'Şeffaf', 'İç yapıları gösterir'], ['color', 'Renkli', 'Bölümleri renklendirir'], ['mening', 'Zarlar', 'Beyin zarlarını açar'], ['flow', 'BOS akışı', 'Sıvının yolunu gösterir']],
  neuron: [['play', '▶ Refleksi oynat', ''], ['mode3', 'Üç nöronlu', ''], ['mode2', 'İki nöronlu', ''], ['slow', 'Yavaş çekim', '']],
  body: [['ans:sym', 'Sempatik', ''], ['ans:para', 'Parasempatik', '']],
};
function buildTools() {
  const box = $('tools'); box.innerHTML = '';
  for (const k in TOOLS) {
    const g = document.createElement('div'); g.className = 'tg'; g.dataset.s = k; g.hidden = k !== app.key;
    g.innerHTML = TOOLS[k].map(([id, l, t]) => `<button class="tool" data-t="${id}" title="${t}">${l}</button>`).join('');
    box.appendChild(g);
  }
}
$('tools').addEventListener('click', e => {
  const b = e.target.closest('.tool'); if (!b) return; const t = b.dataset.t;
  if (app.key === 'brain') {
    if (t === 'color') { app.color = !BR.st.color; BR.set({ color: app.color ? 1 : 0 }); }
    else {
      const v = BR.st[t] ? 0 : 1; BR.set({ [t]: v });
      if (v && t === 'cut') { cam.set({ yaw: Math.PI / 2, pitch: 0.05, target: [0, -3.5, -2] }); }
      if (v && t === 'mening') { cam.set({ yaw: 2.55, pitch: 0.32, target: [0, 0.5, -0.5] }); }
    }
  } else if (app.key === 'neuron') {
    if (t === 'play') NU.play(); else if (t === 'mode3') NU.setMode(3); else if (t === 'mode2') NU.setMode(2); else if (t === 'slow') NU.st.speed = NU.st.speed < 1 ? 1 : 0.45;
  } else if (app.key === 'body') BO.setAns(t.slice(4));
  refreshTools(); refreshActs(); setHover();
});
function refreshTools() {
  document.querySelectorAll('.tool').forEach(b => {
    const t = b.dataset.t; let on = false;
    if (app.key === 'brain') on = !!BR.st[t]; else if (app.key === 'neuron') on = (t === 'mode3' && NU.st.mode === 3) || (t === 'mode2' && NU.st.mode === 2) || (t === 'slow' && NU.st.speed < 1) || (t === 'play' && NU.st.playing);
    else on = t === 'ans:' + BO.st.ans;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  });
  $('bLabels').classList.toggle('on', app.labels); $('bPins').classList.toggle('on', app.pins); $('bAuto').classList.toggle('on', app.auto);
}

/* ---------- dock, sekmeler, üst düğmeler ---------- */
function buildDock() {
  const d = $('dock'); let h = '';
  TOPICS.forEach((T, i) => { if (i === 2 || i === 12) h += '<span class="sep"></span>'; h += `<button data-n="${T.n}" aria-label="${T.n}. ${T.name}"><b>${T.n}</b><span class="tt">${T.name}</span></button>`; });
  d.innerHTML = h;
  d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) selectTopic(+b.dataset.n); });
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { if (app.topic) closeCard(); setScene(b.dataset.s); }));
$('bLabels').addEventListener('click', () => { app.labels = !app.labels; refreshTools(); });
$('bPins').addEventListener('click', () => { app.pins = !app.pins; refreshTools(); });
$('bAuto').addEventListener('click', () => { app.auto = !app.auto; refreshTools(); });
$('bReset').addEventListener('click', () => { cam.set(app.topic ? app.topic.cam : app.sc.cam); });
$('bFull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { } });
window.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { step(1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { step(-1); e.preventDefault(); }
  else if (e.key === 'Escape') { closeCard(); }
  else if (e.key === 'f' || e.key === 'F') $('bFull').click();
  else if (e.key === 'r' || e.key === 'R') $('bReset').click();
  else if (e.key === ' ' && app.started) { app.auto = !app.auto; refreshTools(); e.preventDefault(); }
});

/* ---------- fare / dokunma ---------- */
const ptrs = new Map(); let drag = null, lastHover = 0, pinch = 0;
function ndc(e) { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)]; }
function doPick(e) { const [x, y] = ndc(e); cam.update(R.w / R.h); return pickScene(app.sc.S, cam.ray(x, y)); }
function hitInfo(hit) {
  if (!hit) return null; let id = hit.node.pick.id;
  if (id === 'cerebrum') id = ['', 'frontal', 'parietal', 'temporal', 'occipital'][hit.region] || 'frontal';
  return { id, part: hit.node.pick.part };
}
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, pan: e.button === 2 || e.shiftKey };
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  $('tipEl').hidden = true;
});
canvas.addEventListener('pointermove', e => {
  const prev = ptrs.get(e.pointerId);
  if (prev && ptrs.size === 2) {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch) { const f = pinch / d; cam.g.dist = clamp(cam.g.dist * f, cam.minD, cam.maxD); cam.dist = cam.g.dist; } pinch = d; if (drag) drag.moved = 99; return;
  }
  if (prev && drag) {
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.pan) { const b = cam.basis(), k = cam.dist * 0.0016; for (let i = 0; i < 3; i++) { const dv = (-b.r[i] * dx + b.u[i] * dy) * k; cam.g.target[i] += dv; cam.target[i] += dv; } }
    else { cam.g.yaw -= dx * 0.0055; cam.yaw -= dx * 0.0055; cam.g.pitch = clamp(cam.g.pitch + dy * 0.0055, -1.4, 1.4); cam.pitch = cam.g.pitch; }
    return;
  }
  const now = performance.now(); if (now - lastHover < 45 || e.pointerType === 'touch') return; lastHover = now;
  const h = hitInfo(doPick(e)), tip = $('tipEl');
  const id = h ? h.id : null;
  if (id !== app.hoverId && !(pinEls.some(([p, el]) => el.matches(':hover')))) { app.hoverId = id; setHover(); }
  canvas.style.cursor = h ? 'pointer' : 'grab';
  if (h && app.labels && app.started) { tip.textContent = NAMES[h.id] || h.id; tip.hidden = false; tip.style.transform = `translate(${e.clientX + 14}px,${e.clientY + 16}px)`; } else tip.hidden = true;
});
const endPtr = e => {
  const was = ptrs.has(e.pointerId); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0;
  if (was && drag && drag.moved < 6 && performance.now() - drag.t < 600 && e.type === 'pointerup') {
    const h = hitInfo(doPick(e)); const m = h && HITMAP[app.key][h.id];
    if (m) { selectTopic(m[0], m[1]); } else if (app.topic && !h) { /* boşluğa tıklama: seçimi bırak */ }
  }
  if (!ptrs.size) drag = null;
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('pointerleave', () => { $('tipEl').hidden = true; if (app.hoverId && !ptrs.size) { app.hoverId = null; setHover(); } });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.g.dist = clamp(cam.g.dist * Math.exp(e.deltaY * 0.0011), cam.minD, cam.maxD); }, { passive: false });

/* ---------- döngü ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const sc = app.sc; sc.S.time = now / 1000; sc.update(dt, now / 1000);
  cam.auto = (app.auto && app.started && !drag && !(app.key === 'brain' && BR.st.cut) && !(app.topic && app.key !== 'neuron')) ? 0.1 : 0;
  if (app.key === 'neuron') cam.auto = 0;
  cam.gshift = (app.topic && innerWidth > 760) ? -Math.min(0.3, 440 / innerWidth * 0.95) : 0;
  cam.step(dt); R.render(sc.S, cam, sc.bg); updatePins();
  if (app.key === 'neuron' && NU.st.playing !== app._pl) { app._pl = NU.st.playing; refreshTools(); }
  requestAnimationFrame(frame);
}
buildTools(); buildDock(); cam.minD = BR.camMin; cam.maxD = BR.camMax;
cam.set(Object.assign({}, BR.cam, { dist: BR.cam.dist * 2.1, yaw: -0.6 }), true); cam.set(BR.cam);
buildPins(); refreshTools(); requestAnimationFrame(frame);

$('start').addEventListener('click', () => {
  $('intro').classList.add('out'); app.started = true; cam.set(BR.cam); setTimeout(() => { $('intro').hidden = true; $('hint').classList.add('show'); }, 900);
});
window.__app = { app, BR, NU, BO, cam, selectTopic, closeCard, setScene };
