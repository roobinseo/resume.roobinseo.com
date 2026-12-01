/* Interactive figures for the résumé, drawn in its paper palette.
   Figure 2: the power tower of height n and its minimum (entry 1.4).
   Figure 3: Feynman's F(t) + G(t) = π/4 for the Gaussian integral (entry 1.6). */

const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();

function canvasFor(cv) {
  const r = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * r; cv.height = h * r;
  const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
  return { c, w, h };
}
function axes(c, w, h, P, sx, sy, xs, ys, xlab) {
  c.strokeStyle = v('--ink'); c.lineWidth = 1; c.beginPath();
  c.moveTo(P.l, P.t); c.lineTo(P.l, h - P.b); c.lineTo(w - P.r, h - P.b); c.stroke();
  c.fillStyle = v('--soft'); c.font = `12px ${v('--sans')}`; c.textAlign = 'center';
  xs.forEach(x => { c.fillText(x, sx(x), h - P.b + 17); c.beginPath(); c.moveTo(sx(x), h - P.b); c.lineTo(sx(x), h - P.b + 4); c.stroke(); });
  c.textAlign = 'right'; ys.forEach(y => { c.fillText(y, P.l - 8, sy(y) + 4); c.beginPath(); c.moveTo(P.l - 4, sy(y)); c.lineTo(P.l, sy(y)); c.stroke(); });
  c.textAlign = 'left'; c.font = `italic 14px ${v('--serif')}`; c.fillStyle = v('--ink'); c.fillText(xlab, w - P.r - 8, h - P.b - 8);
}
function onResize(fn) { let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fn, 120); }); }

/* ---------- Figure 2: power tower ---------- */
export function towerFigure({ canvas, slider, out, readout }) {
  const EE = Math.exp(-Math.E), IE = 1 / Math.E;
  const tower = (x, n) => { let t = x; for (let k = 1; k < n; k++) t = x ** t; return t; };
  const MIN = {};
  for (let n = 2; n <= 40; n += 2) {               // coarse scan, then ternary refinement
    let best = 0.37, bv = Infinity;
    for (let x = 0.0005; x <= 0.5; x += 0.0005) { const t = tower(x, n); if (t < bv) { bv = t; best = x; } }
    let lo = Math.max(1e-6, best - 0.0005), hi = best + 0.0005;
    for (let i = 0; i < 60; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; tower(a, n) < tower(b, n) ? hi = b : lo = a; }
    const x = (lo + hi) / 2; MIN[n] = { x, y: tower(x, n) };
  }
  let n = +slider.value;
  function draw() {
    const { c, w, h } = canvasFor(canvas), P = { l: 40, r: 12, t: 10, b: 30 };
    const sx = x => P.l + x / 1.5 * (w - P.l - P.r), sy = y => h - P.b - y / 1.6 * (h - P.t - P.b);
    axes(c, w, h, P, sx, sy, [0, 0.5, 1, 1.5], [0, 0.5, 1, 1.5], 'x');
    c.strokeStyle = v('--b'); c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath();
    c.moveTo(sx(EE), sy(0)); c.lineTo(sx(EE), sy(1.6)); c.moveTo(sx(0), sy(IE)); c.lineTo(sx(1.5), sy(IE)); c.stroke(); c.setLineDash([]);
    c.fillStyle = v('--b'); c.font = `italic 13px ${v('--serif')}`; c.textAlign = 'left'; c.fillText('x = e⁻ᵉ', sx(EE) + 5, sy(1.6) + 12);
    const curve = (k, col, lw) => {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); let pen = false; const steps = Math.round(w * 1.5);
      for (let i = 1; i <= steps; i++) {
        const x = 1.5 * i / steps, y = tower(x, k);
        if (!isFinite(y) || y > 1.8) { pen = false; continue; }
        pen ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y)); pen = true;
      }
      c.stroke();
    };
    for (let k = 1; k < n; k++) curve(k, `rgba(26,34,51,${(0.06 + 0.16 * k / n).toFixed(2)})`, 1);
    curve(n, v('--a'), 2.2);
    c.fillStyle = v('--c');
    for (let k = 2; k <= n; k += 2) { const m = MIN[k]; c.globalAlpha = k === n ? 1 : 0.5; c.beginPath(); c.arc(sx(m.x), sy(m.y), k === n ? 4.5 : 2.6, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    out.textContent = n;
    readout.textContent = n === 1 ? 'Height 1 is the line y = x.'
      : n % 2 ? 'Odd height: no minimum; the curve falls toward 0.'
      : `Minimum at x = ${MIN[n].x.toFixed(4)}, still ${(MIN[n].x - EE).toFixed(4)} right of e⁻ᵉ.`;
  }
  slider.addEventListener('input', () => { n = +slider.value; draw(); });
  onResize(draw); draw();
}

/* ---------- Figure 3: Feynman's trick for the Gaussian integral ---------- */
export function gaussFigure({ canvas, slider, out, readout, fbar, gbar }) {
  const Q = Math.PI / 4;
  const simpson = (f, a, b, n = 400) => { if (b === a) return 0; const hh = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * hh); return s * hh / 3; };
  const bell = x => Math.exp(-x * x), helper = t => x => Math.exp(-t * t * (1 + x * x)) / (1 + x * x);
  let t = +slider.value;
  function panel(c, x0, pw, h, f, a, b, lo, hi, xs, shade, line, label) {
    const P = { l: x0 + 34, r: 0, t: 18, b: 30 }, W = x0 + pw;
    const sx = x => P.l + (x - lo) / (hi - lo) * (W - P.l - 8), sy = y => h - P.b - y / 1.1 * (h - P.t - P.b);
    c.strokeStyle = v('--ink'); c.lineWidth = 1; c.beginPath(); c.moveTo(P.l, P.t); c.lineTo(P.l, h - P.b); c.lineTo(W - 8, h - P.b); c.stroke();
    c.fillStyle = v('--soft'); c.font = `12px ${v('--sans')}`; c.textAlign = 'center'; xs.forEach(x => c.fillText(x, sx(x), h - P.b + 17));
    c.textAlign = 'right'; [0, 1].forEach(y => c.fillText(y, P.l - 7, sy(y) + 4));
    if (b > a) {
      c.fillStyle = shade; c.beginPath(); c.moveTo(sx(a), sy(0));
      for (let i = 0; i <= 160; i++) { const x = a + (b - a) * i / 160; c.lineTo(sx(x), sy(f(x))); }
      c.lineTo(sx(b), sy(0)); c.closePath(); c.fill();
    }
    c.strokeStyle = line; c.lineWidth = 1.8; c.beginPath();
    for (let i = 0; i <= 240; i++) { const x = lo + (hi - lo) * i / 240; i ? c.lineTo(sx(x), sy(f(x))) : c.moveTo(sx(x), sy(f(x))); }
    c.stroke();
    c.fillStyle = v('--ink'); c.font = `italic 14px ${v('--serif')}`; c.textAlign = 'left'; c.fillText(label, P.l + 8, P.t + 2);
  }
  function draw() {
    const { c, w, h } = canvasFor(canvas), half = w / 2;
    const a = simpson(bell, 0, t), f = simpson(helper(t), 0, 1), g = a * a;
    panel(c, 0, half - 10, h, bell, 0, Math.min(t, 3), -3, 3, [-3, 0, 3], 'rgba(176,127,0,0.35)', v('--ink'), 'e⁻ˣ², shaded from 0 to t');
    panel(c, half + 10, half - 10, h, helper(t), 0, 1, 0, 1, [0, 0.5, 1], 'rgba(46,94,158,0.3)', v('--b'), 'the helper, on 0 ≤ x ≤ 1');
    const fw = f / Q * 100;
    fbar.style.flex = `0 0 ${fw}%`; gbar.style.flex = `0 0 ${100 - fw}%`;
    fbar.textContent = fw > 12 ? 'F' : ''; gbar.textContent = fw < 88 ? 'G' : '';
    out.textContent = t.toFixed(2);
    readout.textContent = `F = ${f.toFixed(6)}, G = ${g.toFixed(6)}, F + G = ${(f + g).toFixed(9)} = π/4`;
  }
  slider.addEventListener('input', () => { t = +slider.value; draw(); });
  onResize(draw); draw();
}

/* ---------- Figure 2: Bayes' rule across four instruments (illustration) ---------- */
export const SENSORS = [   // made-up reliabilities for illustration: P(reads "ice" | ice), P(reads "ice" | dry)
  { name: 'LEND', what: 'neutrons: hydrogen below the surface', hit: 0.75, fa: 0.15 },
  { name: 'Mini-RF', what: 'radar: rough rock can mimic ice', hit: 0.65, fa: 0.25 },
  { name: 'Diviner', what: 'temperature: cold enough to trap ice', hit: 0.95, fa: 0.40 },
  { name: 'LOLA', what: 'laser: unusually bright surface', hit: 0.60, fa: 0.15 },
];
const logit = p => Math.log(p / (1 - p)), sig = z => 1 / (1 + Math.exp(-z));
export function bayesFigure({ chips, canvas, prior, priorOut, table, readout, threshold = 0.5 }) {
  const read = SENSORS.map(() => true);
  const step = (k, on) => on ? Math.log(SENSORS[k].hit / SENSORS[k].fa) : Math.log((1 - SENSORS[k].hit) / (1 - SENSORS[k].fa));
  function rates(p0) {                       // exact, over all 16 combinations of readings
    let fa = 0, det = 0;
    for (let m = 0; m < 16; m++) {
      let pi = 1, pd = 1, z = logit(p0);
      SENSORS.forEach((s, k) => { const on = (m >> k) & 1; pi *= on ? s.hit : 1 - s.hit; pd *= on ? s.fa : 1 - s.fa; z += step(k, on); });
      if (sig(z) >= threshold) { fa += pd; det += pi; }
    }
    return { fa, det };
  }
  chips.innerHTML = '';
  SENSORS.forEach((s, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip';
    b.addEventListener('click', () => { read[k] = !read[k]; draw(); });
    chips.append(b); s.btn = b;
  });
  function draw() {
    const p0 = +prior.value / 100; priorOut.textContent = Math.round(p0 * 100) + '%';
    SENSORS.forEach((s, k) => {
      s.btn.setAttribute('aria-pressed', read[k]);
      s.btn.innerHTML = `<b>${s.name}</b> ${read[k] ? 'sees ice' : 'sees nothing'}<span>${s.what}</span>`;
    });
    // the evidence path
    const { c, w, h } = canvasFor(canvas), P = { l: 92, r: 18, t: 12, b: 30 };
    const sx = p => P.l + p * (w - P.l - P.r), rows = SENSORS.length + 1, rh = (h - P.t - P.b) / rows, ry = i => P.t + (i + 0.5) * rh;
    c.strokeStyle = v('--rule'); c.lineWidth = 1;
    [0, 0.25, 0.5, 0.75, 1].forEach(p => { c.beginPath(); c.moveTo(sx(p), P.t); c.lineTo(sx(p), h - P.b); c.stroke(); });
    c.fillStyle = v('--soft'); c.font = `12px ${v('--sans')}`; c.textAlign = 'center';
    [0, 0.25, 0.5, 0.75, 1].forEach(p => c.fillText(Math.round(p * 100) + '%', sx(p), h - P.b + 17));
    c.strokeStyle = v('--ink'); c.setLineDash([4, 4]); c.beginPath(); c.moveTo(sx(threshold), P.t - 4); c.lineTo(sx(threshold), h - P.b); c.stroke(); c.setLineDash([]);
    c.fillStyle = v('--ink'); c.textAlign = 'left'; c.font = `italic 13px ${v('--serif')}`; c.fillText('flag as ice →', sx(threshold) + 6, P.t + 6);
    let z = logit(p0); const pts = [[p0, 'Before']];
    SENSORS.forEach((s, k) => { z += step(k, read[k]); pts.push([sig(z), '+ ' + s.name]); });
    c.textAlign = 'right'; c.font = `13px ${v('--sans')}`;
    pts.forEach(([p, lab], i) => { c.fillStyle = i === rows - 1 ? v('--ink') : v('--soft'); c.fillText(lab, P.l - 12, ry(i) + 4); });
    c.strokeStyle = v('--b'); c.lineWidth = 1.6; c.beginPath();
    pts.forEach(([p], i) => i ? c.lineTo(sx(p), ry(i)) : c.moveTo(sx(p), ry(i))); c.stroke();
    pts.forEach(([p], i) => {
      const last = i === rows - 1;
      c.fillStyle = last ? (p >= threshold ? v('--c') : v('--ink')) : v('--paper'); c.strokeStyle = last ? c.fillStyle : v('--b');
      c.lineWidth = 1.6; c.beginPath(); c.arc(sx(p), ry(i), last ? 7 : 4.5, 0, 7); c.fill(); c.stroke();
    });
    const final = pts[rows - 1][0];
    c.fillStyle = v('--ink'); c.textAlign = final > 0.85 ? 'right' : 'left'; c.font = `500 13px ${v('--sans')}`;
    c.fillText(`${(final * 100).toFixed(final > 0.995 || final < 0.005 ? 1 : 0)}% ice`, sx(final) + (final > 0.85 ? -12 : 12), ry(rows - 1) + 4);
    // many spots: false alarms and detections
    const f = rates(p0), rowsHtml = SENSORS.map(s => [s.name + ' alone', s.fa, s.hit, false]).concat([['All four, fused', f.fa, f.det, true]]);
    table.innerHTML = '<tr><th></th><th>Dry spots flagged</th><th>Icy spots caught</th></tr>' + rowsHtml.map(([n, fa, det, fused]) =>
      `<tr${fused ? ' class="fused"' : ''}><td>${n}</td><td><i style="--w:${(fa * 100).toFixed(1)}%"></i>${(fa * 100).toFixed(1)}%</td><td><i style="--w:${(det * 100).toFixed(1)}%"></i>${(det * 100).toFixed(1)}%</td></tr>`).join('');
    readout.textContent = `With these readings the chance of ice goes from ${Math.round(p0 * 100)}% to ${(final * 100).toFixed(1)}%, so the spot is ${final >= threshold ? '' : 'not '}flagged.`;
  }
  prior.addEventListener('input', draw); onResize(draw); draw();
}

/* ---------- Figure 5: two hours of reports, by hand and with HAMAT ---------- */
export function raceFigure({ lanes, clock, button, reduce }) {
  const HOURS = 2, MS_PER_MIN = 40;
  const lane = el => ({ bar: el.querySelector('.prog i'), count: el.querySelector('.count'), pile: el.querySelector('.pile') });
  const hand = lane(lanes[0]), app = lane(lanes[1]);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const appTimes = []; { let t = 0; while (true) { const d = 5 + 2 * rnd(); if (t + d > HOURS * 60) break; t += d; appTimes.push(t); } }
  let raf = null;
  function show(min) {
    const done = n => { let k = 0; for (const t of appTimes) if (t <= min) k++; return k; };
    const nHand = min >= 120 ? 1 : 0, nApp = done(min);
    hand.bar.style.width = `${Math.min(1, (min % 120) / 120 + (min >= 120 ? 1 : 0)) * 100}%`;
    const last = appTimes.filter(t => t <= min).pop() || 0, next = appTimes.find(t => t > min);
    app.bar.style.width = next ? `${((min - last) / (next - last)) * 100}%` : '100%';
    hand.count.textContent = `${nHand} report${nHand === 1 ? '' : 's'}`;
    app.count.textContent = `${nApp} report${nApp === 1 ? '' : 's'}`;
    hand.pile.style.setProperty('--n', nHand); app.pile.style.setProperty('--n', nApp);
    const hh = Math.floor(min / 60), mm = Math.floor(min % 60);
    clock.textContent = `${hh}:${String(mm).padStart(2, '0')} of 2:00 hours`;
  }
  function run() {
    if (raf) return;
    if (reduce) { show(HOURS * 60); return; }
    const start = performance.now(); button.disabled = true;
    const tick = now => {
      const min = Math.min(HOURS * 60, (now - start) / MS_PER_MIN); show(min);
      if (min < HOURS * 60) raf = requestAnimationFrame(tick); else { raf = null; button.disabled = false; button.textContent = 'Run it again'; }
    };
    raf = requestAnimationFrame(tick);
  }
  button.addEventListener('click', run);
  show(0);
}

/* ---------- Figure 6: one training step of a tiny network ---------- */
export function backpropFigure({ canvas, buttons, readout, lossCanvas }) {
  const x = [1.0, 0.5], y = 1, lr = 0.1;
  let W1, b1, W2, b2, fwd = null, grad = null, phase = 'idle', hist = [];
  function reset() { W1 = [[0.5, -0.3], [0.8, 0.2]]; b1 = [0.1, -0.1]; W2 = [0.6, -0.4]; b2 = 0.05; fwd = grad = null; phase = 'idle'; hist = []; }
  function forward() {
    const z = W1.map((r, j) => r[0] * x[0] + r[1] * x[1] + b1[j]), hdn = z.map(q => Math.max(0, q));
    const out = W2[0] * hdn[0] + W2[1] * hdn[1] + b2, L = 0.5 * (out - y) ** 2;
    fwd = { z, hdn, out, L }; grad = null; phase = 'forward';
  }
  function backward() {
    if (!fwd) forward();
    const dout = fwd.out - y;                                       // dL/d(out)
    const dW2 = fwd.hdn.map(q => dout * q), db2 = dout;
    const dh = W2.map(w => dout * w), dz = dh.map((g, j) => fwd.z[j] > 0 ? g : 0);   // ReLU passes gradient only where it was on
    const dW1 = dz.map(g => [g * x[0], g * x[1]]), db1 = dz;
    grad = { dout, dW2, db2, dW1, db1 }; phase = 'backward';
  }
  function update() {
    if (!grad) backward();
    W2 = W2.map((w, j) => w - lr * grad.dW2[j]); b2 -= lr * grad.db2;
    W1 = W1.map((r, j) => r.map((w, i) => w - lr * grad.dW1[j][i])); b1 = b1.map((b, j) => b - lr * grad.db1[j]);
    hist.push(fwd.L); forward(); phase = 'update';
  }
  const f = q => (q >= 0 ? ' ' : '') + q.toFixed(3);
  function draw() {
    const { c, w, h } = canvasFor(canvas);
    const col = [w * 0.1, w * 0.45, w * 0.8], N = { x: [[col[0], h * 0.3], [col[0], h * 0.7]], h: [[col[1], h * 0.22], [col[1], h * 0.78]], o: [col[2], h * 0.5] };
    const edge = (a, b, wgt, g, at = 0.5) => {
      const on = phase === 'backward' && g != null;
      c.strokeStyle = on ? v('--a') : v('--ink'); c.globalAlpha = on ? 0.35 + Math.min(0.65, Math.abs(g) * 3) : 0.45;
      c.lineWidth = on ? 1.5 + Math.min(5, Math.abs(g) * 12) : 1 + Math.abs(wgt) * 2;
      c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.globalAlpha = 1;
      const mx = a[0] + (b[0] - a[0]) * at, my = a[1] + (b[1] - a[1]) * at;   // crossing edges meet at the middle, so input labels sit nearer the input
      c.textAlign = 'center';
      if (w < 520) {                     // narrow screens: one short line per edge
        c.font = `11px ${v('--sans')}`; c.fillStyle = v('--paper'); c.fillRect(mx - 21, my - 12, 42, 16);
        c.fillStyle = on ? v('--a') : v('--ink'); c.fillText((on ? g : wgt).toFixed(2), mx, my);
      } else {
        c.font = `12px ${v('--sans')}`; c.fillStyle = v('--paper'); c.fillRect(mx - 30, my - 15, 60, on ? 32 : 18);
        c.fillStyle = v('--ink'); c.fillText(`w ${f(wgt)}`, mx, my - 2);
        if (on) { c.fillStyle = v('--a'); c.fillText(`∂ ${f(g)}`, mx, my + 13); }
      }
    };
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) edge(N.x[i], N.h[j], W1[j][i], grad && grad.dW1[j][i], i === j ? 0.4 : 0.75);
    for (let j = 0; j < 2; j++) edge(N.h[j], N.o, W2[j], grad && grad.dW2[j]);
    const node = ([cx, cy], top, val, sub, lit) => {
      c.fillStyle = v('--paper'); c.strokeStyle = lit ? v('--b') : v('--ink'); c.lineWidth = lit ? 2.4 : 1.2;
      c.beginPath(); c.arc(cx, cy, 25, 0, 7); c.fill(); c.stroke();
      const below = cy > h * 0.6;                     // lower nodes get their title underneath, clear of the edges
      c.fillStyle = v('--ink'); c.textAlign = 'center'; c.font = `italic 13px ${v('--serif')}`; c.fillText(top, cx, below ? cy + 42 : cy - 32);
      c.font = `500 13px ${v('--sans')}`; c.fillText(val, cx, cy + 5);
      if (sub) { c.fillStyle = v('--soft'); c.font = `12px ${v('--sans')}`; c.fillText(sub, cx, below ? cy + 57 : cy + 44); }
    };
    const lit = phase === 'forward' || phase === 'update';
    node(N.x[0], 'x₁', x[0].toFixed(1)); node(N.x[1], 'x₂', x[1].toFixed(1));
    for (let j = 0; j < 2; j++) node(N.h[j], `h${j ? '₂' : '₁'} = ReLU`, fwd ? fwd.hdn[j].toFixed(3) : '?', fwd && fwd.z[j] <= 0 ? 'off' : '', lit);
    node(N.o, 'output', fwd ? (Math.abs(fwd.out) < 5e-4 ? 0 : fwd.out).toFixed(3) : '?', `target ${y}`, lit);
    c.textAlign = 'right'; c.fillStyle = v('--ink'); c.font = `500 13px ${v('--sans')}`;
    c.fillText(fwd ? `loss = ${fwd.L.toFixed(4)}` : 'loss: not yet computed', w - 4, 16);
    // loss history
    const L = canvasFor(lossCanvas), pts = hist.concat(fwd ? [fwd.L] : []);
    L.c.strokeStyle = v('--ink'); L.c.lineWidth = 1; L.c.beginPath(); L.c.moveTo(30, 6); L.c.lineTo(30, L.h - 18); L.c.lineTo(L.w - 4, L.h - 18); L.c.stroke();
    L.c.fillStyle = v('--soft'); L.c.font = `11.5px ${v('--sans')}`; L.c.textAlign = 'right'; L.c.fillText('0.5', 26, 12); L.c.fillText('0', 26, L.h - 16);
    L.c.textAlign = 'left'; L.c.fillText('loss after each update', 36, L.h - 4);
    if (pts.length) {
      const sx = i => 30 + (i + 0.5) * (L.w - 38) / Math.max(20, pts.length), sy = q => L.h - 18 - Math.min(1, q / 0.5) * (L.h - 26);
      L.c.strokeStyle = v('--c'); L.c.lineWidth = 2; L.c.beginPath(); pts.forEach((q, i) => i ? L.c.lineTo(sx(i), sy(q)) : L.c.moveTo(sx(i), sy(q))); L.c.stroke();
      L.c.fillStyle = v('--c'); pts.forEach((q, i) => { L.c.beginPath(); L.c.arc(sx(i), sy(q), 2.4, 0, 7); L.c.fill(); });
    }
    readout.textContent = ({
      idle: () => 'Press Forward to send the input through the network.',
      forward: () => 'Forward pass done: each node shows its value. Press Backward to send the error back.',
      backward: () => `Backward pass done: gold numbers are ∂loss/∂w, found with the chain rule from the output back.${fwd.z.some(q => q <= 0) ? ' An off ReLU passes no gradient.' : ''}`,
      update: () => `SGD moved every weight a step of ${lr} against its gradient. Loss is now ${fwd.L.toFixed(4)}.`,
    })[phase]();
  }
  let busy = false;
  const act = { forward, backward, update, reset,
    train: async () => { if (busy) return; busy = true; for (let k = 0; k < 15; k++) { update(); draw(); await new Promise(r => setTimeout(r, 120)); } busy = false; } };
  for (const [k, b] of Object.entries(buttons)) b.addEventListener('click', async () => { if (busy) return; await act[k](); draw(); });
  reset(); onResize(draw); draw();
}

/* ---------- Figure 7: real training runs, our engine vs PyTorch ---------- */
export function cnnFigure({ chips, canvas, table, readout, runs }) {
  const ORDER = [['Adam 0.001', 'Adam', 'learning rate 0.001'], ['Adam 0.01', 'Adam', 'learning rate 0.01'],
                 ['SGD 0.01', 'SGD', 'learning rate 0.01'], ['SGD 0.001', 'SGD', 'learning rate 0.001']];
  let key = ORDER[0][0];
  chips.innerHTML = ORDER.map(([k, a, b]) => `<button type="button" class="chip" data-k="${k}"><b>${a}</b>${b}</button>`).join('');
  const STEPS = 4690, EPOCH = 938;
  function draw() {
    const r = runs[key], { c, w, h } = canvasFor(canvas), P = { l: 40, r: 12, t: 12, b: 30 };
    const sx = s => P.l + s / STEPS * (w - P.l - P.r), LO = Math.log10(0.01), HI = Math.log10(4), sy = y => h - P.b - (Math.log10(Math.max(y, 0.01)) - LO) / (HI - LO) * (h - P.t - P.b);
    c.strokeStyle = v('--rule'); c.lineWidth = 1;
    for (let e = 1; e < 5; e++) { c.beginPath(); c.moveTo(sx(e * EPOCH), P.t); c.lineTo(sx(e * EPOCH), h - P.b); c.stroke(); }
    c.strokeStyle = v('--ink'); c.beginPath(); c.moveTo(P.l, P.t); c.lineTo(P.l, h - P.b); c.lineTo(w - P.r, h - P.b); c.stroke();
    c.fillStyle = v('--soft'); c.font = `12px ${v('--sans')}`; c.textAlign = 'center';
    for (let e = 1; e <= 5; e++) c.fillText(w < 520 ? e : `epoch ${e}`, sx((e - 0.5) * EPOCH), h - P.b + 17);
    c.textAlign = 'right'; [0.01, 0.1, 1].forEach(y => { c.fillText(y, P.l - 8, sy(y) + 4); c.beginPath(); c.moveTo(P.l - 4, sy(y)); c.lineTo(P.l, sy(y)); c.stroke(); });
    c.save(); c.translate(12, sy(0.1)); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillText('training loss', 0, 0); c.restore();
    const line = (L, col, lw, dash) => {
      c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash); c.beginPath();
      L.forEach((y, i) => { const X = sx(i * 20 + 10), Y = sy(y); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); c.setLineDash([]);
    };
    line(r.torch.loss, 'rgba(26,34,51,.22)', 5, []);
    line(r.ours.loss, v('--b'), 1.4, []);
    const row = (name, f) => `<tr><td>${name}</td><td>${f(r.ours)}</td><td>${f(r.torch)}</td></tr>`;
    table.innerHTML = '<thead><tr><th></th><th>Our engine</th><th>PyTorch</th></tr></thead><tbody>'
      + row('Test accuracy', x => x.acc.toFixed(2) + '%') + row('Seconds per epoch', x => x.sec.toFixed(1))
      + row('Peak memory', x => x.mem + ' MB') + '</tbody>';
    const gap = Math.abs(r.ours.acc - r.torch.acc).toFixed(2);
    readout.textContent = r.ours.acc < 20
      ? 'Too small a step: both frameworks stall at loss ln 10 ≈ 2.30 and label every test digit “1”, which is right 11.35% of the time. They fail identically.'
      : `Both reach about ${r.ours.acc.toFixed(1)}% on the 10,000 test digits, ${gap} points apart. Ours runs ${(r.ours.sec / r.torch.sec).toFixed(1)}× slower in pure NumPy.`;
    [...chips.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === key));
  }
  chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) { key = b.dataset.k; draw(); } });
  draw(); onResize(draw);
}
