// Shared stack-plot renderer for the prototypes.
const m = (y, mo) => (y - 2024) * 12 + (mo - 1);
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const fmt = t => MON[((Math.floor(t) % 12) + 12) % 12] + ' ' + (2024 + Math.floor(t / 12));
export const T0 = m(2024, 4.5), T1 = m(2026, 12);
export const at = (y, mo) => m(y, mo) + 0.4;

export const CHANNELS = [
  { key: 'a', name: 'Research', events: [
    { t: at(2024,5),  h: .38, id: 'gauss',   label: 'Gaussian integral' },
    { t: at(2024,10), h: .5,  id: 'tet1',    label: 'Tetration minima', show: true },
    { t: at(2025,4),  h: .42, id: 'rod',     label: 'Deformable rod' },
    { t: at(2025,5),  h: .45, id: 'tet2',    label: 'Tetration asymptotics' },
    { t: at(2025,9),  h: .68, id: 'ssl',     label: 'Joined SSL', show: true },
    { t: at(2026,1),  h: .5,  id: 'herr',    label: 'Herr Lab' },
    { t: at(2026,5),  h: .88, id: 'npwee',   label: 'NASA PI', show: true },
    { t: at(2026,8),  h: .8,  id: 'mca',     label: 'Chief Scientist', show: true },
    { t: at(2026,9),  h: .9,  id: 'coffies', label: 'COFFIES', show: true },
  ]},
  { key: 'b', name: 'Engineering', events: [
    { t: at(2025,8),  h: .62, id: 'cnn',    label: 'CNN from scratch', show: true },
    { t: at(2026,9),  h: .55, id: 'hirsch', label: 'Hirschmann' },
    { t: at(2026,6),  h: .6,  id: 'hanon',  label: 'Hanon, full-stack' },
    { t: at(2026,9),  h: .95, id: 'hanon',  label: 'Hanon', show: true },
    { t: at(2026,10), h: .7,  id: 'meimei', label: 'Mei Mei', show: true, side: 'r' },
  ]},
  { key: 'c', name: 'Ventures', events: [
    { t: at(2026,3),  h: .6,  id: 'bbb',     label: 'Bi Bim Bab', show: true },
    { t: at(2026,6),  h: .5,  id: 'think',   label: 'Think Academy' },
    { t: at(2026,7),  h: .85, id: 'express', label: 'Express Byte', show: true },
    { t: at(2026,8),  h: .45, id: 'insta',   label: '@itsroobinseo' },
  ]},
];

/* opts: colors[3], ink, soft, grid, paper, ph (panel height), onPick(e,ch), labels (bool), plabel font */
export function drawStack(svg, o) {
  const W = 1064, PH = o.ph || 124, GAP = 16, TOP = 6, n = CHANNELS.length;
  const BOT = TOP + n * PH + (n - 1) * GAP, H = BOT + 30;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const x = t => (t - T0) / (T1 - T0) * W, tx = px => T0 + px / W * (T1 - T0);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (nm, a, p = svg) => { const e = document.createElementNS(NS, nm); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const txt = (a, s, p) => { const e = el('text', a, p); e.textContent = s; return e; };
  const axisFont = `font:400 12px ${o.sans}; fill:${o.soft}`;

  for (const yr of [2025, 2026]) {
    const gx = x(m(yr, 1));
    el('line', { x1: gx, x2: gx, y1: TOP, y2: BOT, stroke: o.grid });
    txt({ x: gx + 6, y: BOT + 20, style: axisFont }, yr);
  }
  txt({ x: 0, y: BOT + 20, style: axisFont }, 'May 2024');
  txt({ x: W, y: BOT + 20, 'text-anchor': 'end', style: axisFont }, 'Now');

  const marks = document.createElementNS(NS, 'g');
  const traces = [];
  CHANNELS.forEach((ch, k) => {
    const col = o.colors[k];
    const y0 = TOP + k * (PH + GAP), y1 = y0 + PH;
    const yv = v => y1 - Math.min(v, 1.02) * (PH - 34);
    const pts = [];
    for (let i = 0; i <= 480; i++) {
      const t = T0 + (T1 - T0) * i / 480;
      let v = .06 + .025 * Math.sin(t * (1.3 + k * .4) + k) + (rnd() - .5) * .045;
      for (const e of ch.events) { const dt = t - e.t; if (dt >= -0.25) v += e.h * (dt < 0 ? Math.exp(dt * 12) : Math.exp(-dt / 0.85)) * .85; }
      pts.push([x(t), yv(v)]);
    }
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    el('line', { x1: 0, x2: W, y1, y2: y1, stroke: o.grid, 'pointer-events': 'none' });
    el('path', { d: d + `L${W} ${y1}L0 ${y1}Z`, fill: col, opacity: o.areaOpacity ?? .09, 'pointer-events': 'none' });
    const tr = el('path', { d, fill: 'none', stroke: col, 'stroke-width': 1.6, 'stroke-linejoin': 'round', class: 'trace', 'pointer-events': 'none' });
    tr.style.setProperty('--len', Math.ceil(tr.getTotalLength()));
    tr.style.setProperty('--delay', (0.15 + k * 0.25) + 's');
    traces.push(tr);
    txt({ x: 0, y: y0 + 14, style: `font:italic 400 15px ${o.serif}; fill:${o.ink}` }, `(${ch.key}) ${ch.name}`);
    ch.events.forEach(e => {
      let best = null;
      for (const p of pts) if (p[0] >= x(e.t) - 2 && p[0] <= x(e.t) + 14 && (!best || p[1] < best[1])) best = p;
      e.px = best[0]; e.py = best[1];
      if (e.show && o.labels !== false)
        txt({ x: e.side ? e.px + 9 : e.px - 9, y: e.py - 4, 'text-anchor': e.side ? 'start' : 'end', class: 'lbl',
          style: `font:400 12.5px ${o.sans}; fill:${o.ink}; paint-order:stroke; stroke:${o.paper}; stroke-width:4px` }, e.label, marks);
      const hit = el('circle', { cx: e.px, cy: e.py, r: 14, fill: 'transparent', style: 'cursor:pointer' }, marks);
      const c = el('circle', { cx: e.px, cy: e.py, r: 5, fill: o.paper, stroke: col, 'stroke-width': 1.5, tabindex: 0, role: 'link',
        class: 'pk', 'aria-label': `(${ch.key}) ${e.label}, ${fmt(e.t)}`, style: 'cursor:pointer' }, marks);
      e.dot = c; e.col = col;
      const pick = () => o.onPick && o.onPick(e, ch, k);
      c.addEventListener('click', pick); hit.addEventListener('click', pick);
      c.addEventListener('keydown', ev => { if (ev.key === 'Enter') pick(); });
    });
  });
  const hair = el('line', { x1: 0, x2: 0, y1: TOP, y2: BOT, stroke: o.ink, 'stroke-width': 1, opacity: 0, 'pointer-events': 'none', class: 'hair' });
  svg.appendChild(marks);

  const setCursor = t => {
    if (t == null) { hair.setAttribute('opacity', 0); return; }
    const px = x(t); hair.setAttribute('x1', px); hair.setAttribute('x2', px); hair.setAttribute('opacity', .6);
    CHANNELS.forEach(ch => ch.events.forEach(e => e.dot.setAttribute('stroke-width', Math.abs(e.t - t) < .6 ? 3 : 1.5)));
  };
  const nearest = t => CHANNELS.map(ch => {
    let hit = null; for (const e of ch.events) if (e.t <= t + 0.3 && t - e.t < 1.5 && (!hit || e.t > hit.t)) hit = e; return hit;
  });
  /* Light up the peaks of one entry (a list of ids, e.g. ['hanon']); null clears. */
  const highlight = ids => CHANNELS.forEach(ch => ch.events.forEach(e => {
    const on = !!ids && ids.includes(e.id);
    e.dot.setAttribute('r', on ? 8 : 5); e.dot.setAttribute('fill', on ? e.col : o.paper);
  }));
  return { x, tx, W, setCursor, nearest, highlight };
}
