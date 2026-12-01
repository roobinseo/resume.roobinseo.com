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
