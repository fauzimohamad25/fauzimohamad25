// Pure SVG renderers for the profile README. build.mjs does the file I/O.
// Every renderer takes a theme so each graphic ships in a light and a dark variant.

export const THEMES = {
  dark: {
    surface: '#161b22', raised: '#1c2230', border: '#30363d', grid: '#21262d',
    text: '#e6edf3', muted: '#9198a1', dim: '#6e7681', today: '#f85149', live: '#3fb950',
    pillar: { ai: '#2dd4bf', build: '#60a5fa', delivery: '#f5a524', edu: '#94a3b8', ops: '#94a3b8', side: '#8b87a8' },
  },
  light: {
    surface: '#f6f8fa', raised: '#ffffff', border: '#d0d7de', grid: '#e4e8ec',
    text: '#1f2328', muted: '#59636e', dim: '#818b98', today: '#cf222e', live: '#1a7f37',
    pillar: { ai: '#0f766e', build: '#1d4ed8', delivery: '#b45309', edu: '#57606a', ops: '#57606a', side: '#7d7896' },
  },
};


const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** "2025-01" or a Date -> month count since year 0 (Dates keep a fractional day part). */
export const monthNum = (v) => {
  if (v instanceof Date) return v.getUTCFullYear() * 12 + v.getUTCMonth() + (v.getUTCDate() - 1) / 31;
  const [y, m] = v.split('-').map(Number);
  return y * 12 + (m - 1);
};
export const fmtMonth = (v) => `${MONTHS[Number(v.slice(5, 7)) - 1]} ${v.slice(0, 4)}`;

/** shortcut: width estimate from character count, since SVG text cannot be measured server-side. Good enough for system sans fonts. */
export const tw = (s, size, bold = false) => String(s).length * size * (bold ? 0.6 : 0.55);

const FONTS = `.sans{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace}
.grow{transform-box:fill-box;transform-origin:left;animation:grow 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes grow{from{transform:scaleX(0)}}
.rise{transform-box:fill-box;transform-origin:bottom;animation:rise 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{transform:scaleY(0)}}
.fade{animation:fade .8s ease-out both}
@keyframes fade{from{opacity:0}}
.pulse{animation:pulse 2s ease-in-out infinite}
@keyframes pulse{50%{opacity:.3}}`;

const svg = (w, h, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
<title id="t">${esc(title)}</title>
<style>${FONTS}</style>
${body}
</svg>
`;

const r = (n) => Math.round(n * 10) / 10;
const delay = (s) => ` style="animation-delay:${s.toFixed(2)}s"`;
const T = (x, y, s, o = {}) => {
  const { size = 14, fill, weight = 400, anchor = 'start', cls = 'sans', ls = 0 } = o;
  return `<text x="${r(x)}" y="${r(y)}" class="${cls}" font-size="${size}"${weight !== 400 ? ` font-weight="${weight}"` : ''}${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}${ls ? ` letter-spacing="${ls}"` : ''} fill="${fill}">${esc(s)}</text>`;
};
const box = (t, x, y, w, h, o = {}) =>
  `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${o.rx ?? 14}" fill="${o.fill ?? t.surface}" stroke="${o.stroke ?? t.border}"/>`;

/* ------------------------------------------------------------------ hero */

export function renderHero(t, p) {
  const W = 1000, H = 360;
  const P = t.pillar;
  let b = box(t, 0.5, 0.5, W - 1, H - 1, { rx: 18 });
  b += `<defs>
    <radialGradient id="g1" cx="1" cy="0" r="1"><stop offset="0" stop-color="${P.build}" stop-opacity=".16"/><stop offset="1" stop-color="${P.build}" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx=".55" cy="1.1" r=".8"><stop offset="0" stop-color="${P.ai}" stop-opacity=".12"/><stop offset="1" stop-color="${P.ai}" stop-opacity="0"/></radialGradient>
    <radialGradient id="g3" cx="0" cy="0" r=".7"><stop offset="0" stop-color="${P.delivery}" stop-opacity=".10"/><stop offset="1" stop-color="${P.delivery}" stop-opacity="0"/></radialGradient>
  </defs>`;
  for (const g of ['g1', 'g2', 'g3']) b += `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="url(#${g})"/>`;

  // eyebrow: one colored tspan per pillar
  b += `<text x="48" y="88" class="sans fade" font-size="13" font-weight="700" letter-spacing="2">${p.eyebrow
    .map(([s, k], i) => `${i ? `<tspan fill="${t.dim}">  ·  </tspan>` : ''}<tspan fill="${P[k]}">${esc(s)}</tspan>`).join('')}</text>`;
  b += `<g class="fade">${T(46, 154, p.name, { size: 56, weight: 800, fill: t.text, ls: -1.2 })}</g>`;
  p.statement.forEach((line, i) => (b += T(48, 200 + i * 28, line, { size: 19, fill: t.muted })));
  p.eyebrow.map(([, k]) => k).forEach((k, i) =>
    (b += `<rect class="grow" x="${48 + i * 104}" y="266" width="96" height="6" rx="3" fill="${P[k]}"${delay(0.2 + i * 0.15)}/>`));
  b += T(48, 304, p.location, { size: 14, fill: t.dim });

  // "now" panel
  const NX = 600, NY = 40, NW = 352, NH = 280;
  b += box(t, NX, NY, NW, NH, { fill: t.raised });
  b += `<circle class="pulse" cx="${NX + 26}" cy="${NY + 30}" r="5" fill="${t.live}"/>`;
  b += T(NX + 40, NY + 35, 'NOW', { size: 13, weight: 700, ls: 2, fill: t.text });
  b += T(NX + NW - 22, NY + 35, `${p.now.length} active engagements`, { size: 13, fill: t.dim, anchor: 'end' });
  b += `<line x1="${NX + 20}" y1="${NY + 52}" x2="${NX + NW - 20}" y2="${NY + 52}" stroke="${t.border}"/>`;
  const step = (NH - 76) / p.now.length;
  p.now.forEach((n, i) => {
    const y = NY + 80 + i * step;
    b += `<g class="fade"${delay(0.3 + i * 0.15)}>`;
    b += `<rect x="${NX + 20}" y="${y - 15}" width="4" height="38" rx="2" fill="${P[n.pillar]}"/>`;
    b += T(NX + 36, y, n.org, { size: 16, weight: 600, fill: t.text });
    b += T(NX + NW - 22, y, `since ${fmtMonth(n.since)}`, { size: 13, fill: t.dim, anchor: 'end' });
    b += T(NX + 36, y + 20, n.role, { size: 13, fill: t.muted });
    b += `</g>`;
  });
  return svg(W, H, `${p.name}: ${p.eyebrow.map(([s]) => s.toLowerCase()).join(', ')}. Based in Bandung, Indonesia`, b);
}

/* ------------------------------------------------------------------ kpis */

export function renderKpis(t, p) {
  const W = 1000, GAP = 16, TW = (W - 2 * GAP) / 3, TH = 118;
  const rows = Math.ceil(p.kpis.length / 3);
  const H = rows * TH + (rows - 1) * GAP + 2;
  let b = '';
  p.kpis.forEach((k, i) => {
    const x = 1 + (i % 3) * (TW + GAP), y = 1 + Math.floor(i / 3) * (TH + GAP);
    const c = t.pillar[k.pillar];
    b += `<g class="fade"${delay(i * 0.1)}>`;
    b += box(t, x, y, TW - 2, TH);
    b += `<rect x="${r(x)}" y="${y + 20}" width="4" height="${TH - 40}" rx="2" fill="${c}"/>`;
    b += T(x + 26, y + 50, k.value, { size: 34, weight: 800, fill: c, ls: -0.5 });
    b += T(x + 26, y + 78, k.label, { size: 15, weight: 600, fill: t.text });
    b += T(x + 26, y + 99, k.sub, { size: 13, fill: t.muted });
    b += `</g>`;
  });
  return svg(W, H, 'Impact at a glance: ' + p.kpis.map((k) => `${k.value} ${k.label}`).join('; '), b);
}

/* --------------------------------------------------------------- roadmap */

export function renderRoadmap(t, p, now) {
  const W = 1000, X0 = 318, X1 = 972, TOP = 62, GROUP_H = 34, ROW_H = 48, CHILD_H = 30;
  const rm = p.roadmap;
  const m0 = monthNum(rm.rangeStart), m1 = monthNum(rm.rangeEnd);
  const x = (m) => X0 + ((m - m0) / (m1 - m0)) * (X1 - X0);
  const nowM = monthNum(now);
  const rowsH = rm.groups.reduce((s, g) => s + GROUP_H + g.rows.reduce((a, row) => a + ROW_H + (row.children?.length ?? 0) * CHILD_H, 0), 0);
  const H = TOP + rowsH + 58;

  let defs = '';
  const hatch = (c, id) => (defs += `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${c}" fill-opacity=".18"/><rect width="2.5" height="6" fill="${c}" fill-opacity=".75"/></pattern>`);

  let b = box(t, 0.5, 0.5, W - 1, H - 1, { rx: 16 });
  for (let yr = Math.ceil(m0 / 12); yr * 12 < m1; yr++) {
    const gx = x(yr * 12);
    b += `<line x1="${r(gx)}" y1="30" x2="${r(gx)}" y2="${TOP + rowsH}" stroke="${t.grid}"/>`;
    b += T(gx + 6, 44, String(yr), { size: 13, fill: t.muted, cls: 'mono' });
  }
  b += T(28, 44, 'ROLE', { size: 12, weight: 700, ls: 1.5, fill: t.dim });

  let y = TOP, n = 0;
  for (const g of rm.groups) {
    const gc = t.pillar[g.pillar];
    b += `<rect x="16" y="${y + 6}" width="${W - 32}" height="${GROUP_H - 10}" rx="6" fill="${gc}" fill-opacity=".08"/>`;
    b += T(28, y + 24, g.label, { size: 12, weight: 700, ls: 1.8, fill: gc });
    y += GROUP_H;
    for (const row of g.rows) {
      const c = t.pillar[row.pillar ?? g.pillar];
      const s = monthNum(row.start), e = row.end ? monthNum(row.end) + 1 : nowM;
      b += T(28, y + 21, row.title, { size: 15, weight: 600, fill: t.text });
      b += T(28, y + 39, row.org, { size: 13, fill: t.muted });
      b += bar(t, x(s), y + ROW_H / 2 - 9, x(e) - x(s), 18, c, row, n++, X1);
      y += ROW_H;
      for (const ch of row.children ?? []) {
        const cs = monthNum(ch.start), ce = monthNum(ch.end) + 1;
        let fill = c;
        if (ch.approx) { const id = `h${n}`; hatch(c, id); fill = `url(#${id})`; }
        b += T(44, y + 20, `↳ ${ch.title}`, { size: 13, fill: t.muted });
        b += bar(t, x(cs), y + CHILD_H / 2 - 5, x(ce) - x(cs), 10, fill, ch, n++, X1, c);
        y += CHILD_H;
      }
    }
  }
  const nx = x(nowM);
  b += `<line class="pulse" x1="${r(nx)}" y1="52" x2="${r(nx)}" y2="${TOP + rowsH}" stroke="${t.today}" stroke-width="2"/>`;
  b += `<path d="M${r(nx - 6)} 50 h12 l-6 8 z" fill="${t.today}"/>`;
  b += T(nx - 10, 22, 'TODAY', { size: 12, weight: 700, ls: 1.5, fill: t.today, anchor: 'end' });

  const ly = H - 26;
  hatch(t.muted, 'hl');
  b += `<rect x="28" y="${ly - 10}" width="22" height="10" rx="3" fill="${t.muted}"/>` + T(58, ly, 'dated role or project', { size: 13, fill: t.muted });
  let lx = 228;
  if (rm.groups.some((g) => g.rows.some((row) => row.children?.some((c) => c.approx)))) {
    b += `<rect x="${lx}" y="${ly - 10}" width="22" height="10" rx="3" fill="url(#hl)"/>` + T(lx + 30, ly, 'project within that year', { size: 13, fill: t.muted });
    lx += 224;
  }
  b += `<rect x="${lx}" y="${ly - 12}" width="2" height="14" fill="${t.today}"/>` + T(lx + 10, ly, 'today, updated daily', { size: 13, fill: t.muted });

  return svg(W, H, 'Career roadmap as a Gantt chart. ' + rm.groups.map((g) => `${g.label.toLowerCase()}: ${g.rows.map((row) => `${row.title} (${row.start.slice(0, 4)}–${row.end ? row.end.slice(0, 4) : 'now'})`).join(', ')}`).join('. '),
    `<defs>${defs}</defs>${b}`);
}

function bar(t, bx, by, bw, bh, fill, item, i, X1, labelColor) {
  bw = Math.max(bw, 6);
  const label = item.approx ? item.start.slice(0, 4) : `${fmtMonth(item.start)} – ${item.end ? fmtMonth(item.end) : 'now'}`;
  const right = bx + bw + 10 + label.length * 13 * 0.62 < X1; // mono glyphs are wider than tw() assumes
  let s = `<rect class="grow" x="${r(bx)}" y="${r(by)}" width="${r(bw)}" height="${bh}" rx="${bh / 2.5}" fill="${fill}"${delay(0.1 + i * 0.07)}/>`;
  s += T(right ? bx + bw + 10 : bx - 10, by + bh / 2 + 4.5, label, { size: 13, fill: labelColor ?? t.muted, anchor: right ? 'start' : 'end', cls: 'mono' });
  return s;
}

/* ---------------------------------------------------------------- process */

export function renderProcess(t, p) {
  const W = 1000, LANE_H = 150, PAD = 24, GAP = 26;
  const H = p.process.length * LANE_H - 12;
  let b = '', defs = '';
  p.process.forEach((lane, li) => {
    const c = t.pillar[lane.pillar];
    const y0 = 1 + li * LANE_H;
    defs += `<marker id="a${li}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>`;
    b += box(t, 1, y0, W - 2, LANE_H - 14);
    b += `<rect x="1" y="${y0 + 18}" width="4" height="${LANE_H - 50}" rx="2" fill="${c}"/>`;
    b += T(PAD, y0 + 30, lane.title.toUpperCase(), { size: 12, weight: 700, ls: 1.8, fill: c });
    const n = lane.steps.length;
    const sw = (W - 2 * PAD - (n - 1) * GAP) / n, sy = y0 + 46, sh = 70;
    lane.steps.forEach(([title, tools], i) => {
      const sx = PAD + i * (sw + GAP);
      b += `<g class="fade"${delay(li * 0.4 + i * 0.12)}>`;
      b += box(t, sx, sy, sw, sh, { rx: 10, fill: t.raised });
      b += `<circle cx="${r(sx + 18)}" cy="${sy + 22}" r="10" fill="${c}" fill-opacity=".16"/>`;
      b += T(sx + 18, sy + 26.5, String(i + 1), { size: 12, weight: 700, fill: c, anchor: 'middle', cls: 'mono' });
      b += T(sx + 34, sy + 27, title, { size: 14, weight: 600, fill: t.text });
      b += T(sx + 14, sy + 52, tools, { size: 13, fill: t.muted });
      b += `</g>`;
      if (i < n - 1) b += `<line x1="${r(sx + sw + 3)}" y1="${sy + sh / 2}" x2="${r(sx + sw + GAP - 3)}" y2="${sy + sh / 2}" stroke="${c}" stroke-width="2" marker-end="url(#a${li})"/>`;
    });
  });
  return svg(W, H, 'How I deliver. ' + p.process.map((l) => `${l.title}: ${l.steps.map((s) => s[0]).join(', ')}`).join('. '), `<defs>${defs}</defs>${b}`);
}

/* ------------------------------------------------------------- work card */

export function renderWork(t, w) {
  const W = 480, H = 268;
  const c = t.pillar[w.pillar];
  let b = box(t, 0.5, 0.5, W - 1, H - 1, { rx: 16 });
  b += `<rect class="grow" x="24" y="24" width="40" height="5" rx="2.5" fill="${c}"/>`;
  b += T(24, 58, `${w.year}  ·  ${w.role}`, { size: 12, weight: 700, ls: 1.5, fill: c });
  const size = Math.min(22, (W - 48) / (w.title.length * 0.6));
  b += T(24, 92, w.title, { size: r(size), weight: 700, fill: t.text });
  w.body.forEach((line, i) => (b += T(24, 126 + i * 23, line, { size: 15, fill: t.muted })));
  let px = 24;
  for (const tag of w.tags) {
    const pw = tw(tag, 13) + 22;
    b += `<rect x="${r(px)}" y="${H - 52}" width="${r(pw)}" height="28" rx="14" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".35"/>`;
    b += T(px + pw / 2, H - 33, tag, { size: 13, weight: 600, fill: c, anchor: 'middle' });
    px += pw + 8;
  }
  return svg(W, H, `${w.title} (${w.year}), ${w.role.toLowerCase()}: ${w.body.join(' ')}`, b);
}

/* ----------------------------------------------------------- project row */

export function renderProjectRow(t, items) {
  const W = 1000, GAP = 16, n = items.length, CW = (W - (n - 1) * GAP) / n;
  const H = 120 + Math.max(...items.map((it) => it.body.length)) * 21 + 62;
  let b = '';
  items.forEach((it, i) => {
    const x = 0.5 + i * (CW + GAP), c = t.pillar[it.pillar];
    b += `<g class="fade"${delay(i * 0.12)}>`;
    b += box(t, x, 0.5, CW - 1, H - 1);
    b += `<circle class="pulse" cx="${r(x + 28)}" cy="30" r="5" fill="${t.live}"/>`;
    b += T(x + 42, 35, it.eyebrow, { size: 12, weight: 700, ls: 1.4, fill: c });
    b += T(x + 22, 68, it.title, { size: 19, weight: 700, fill: t.text });
    b += T(x + 22, 90, it.sub, { size: 13, fill: t.muted, cls: 'mono' });
    it.body.forEach((line, j) => (b += T(x + 22, 122 + j * 21, line, { size: 14, fill: t.muted })));
    let px = x + 22;
    for (const tag of it.tags) {
      const pw = tw(tag, 13) + 20;
      b += `<rect x="${r(px)}" y="${H - 48}" width="${r(pw)}" height="26" rx="13" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".35"/>`;
      b += T(px + pw / 2, H - 30.5, tag, { size: 13, weight: 600, fill: c, anchor: 'middle' });
      px += pw + 6;
    }
    b += `</g>`;
  });
  return svg(W, H, items.map((it) => `${it.title}, ${it.sub}: ${it.body.join(' ')}`).join(' '), b);
}

/* ---------------------------------------------------------------- toolkit */

/** Lay pills out left to right, wrapping at maxW. Returns pills [{s,x,y,w}] and the total height. */
export function layoutPills(items, maxW, size = 13, padX = 11, gap = 8, rowH = 36) {
  const pills = [];
  let x = 0, y = 0;
  for (const s of items) {
    const w = tw(s, size) + padX * 2;
    if (x > 0 && x + w > maxW) { x = 0; y += rowH; }
    pills.push({ s, x, y, w });
    x += w + gap;
  }
  return { pills, height: y + rowH };
}

export function renderToolkit(t, p) {
  const W = 1000, GAP = 16, CW = (W - 2 * GAP) / 3, IN = 22;
  const cols = p.toolkit.map((g) => layoutPills(g.items, CW - 2 - 2 * IN));
  const CH = 66 + Math.max(...cols.map((c) => c.height)) + 10;
  const LW = tw(p.toolkitAlso.title, 14, true) + 24;
  const also = layoutPills(p.toolkitAlso.items, W - 2 - 2 * IN - LW);
  const AH = also.height + 26;
  const H = CH + GAP + AH + 2;
  const pill = (x, y, w, s, c) =>
    `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="28" rx="14" fill="${c ?? t.raised}" fill-opacity="${c ? 0.12 : 1}" stroke="${c ?? t.border}" stroke-opacity="${c ? 0.4 : 1}"/>` +
    T(x + w / 2, y + 19, s, { size: 13, weight: c ? 600 : 400, fill: c ?? t.muted, anchor: 'middle' });
  let b = '';
  p.toolkit.forEach((g, i) => {
    const c = t.pillar[g.pillar];
    const x = 1 + i * (CW + GAP);
    b += `<g class="fade"${delay(i * 0.12)}>`;
    b += box(t, x, 1, CW - 2, CH);
    b += `<rect x="${r(x + IN)}" y="22" width="28" height="4" rx="2" fill="${c}"/>`;
    b += T(x + IN, 50, g.title, { size: 16, weight: 700, fill: t.text });
    for (const pl of cols[i].pills) b += pill(x + IN + pl.x, 66 + pl.y, pl.w, pl.s, c);
    b += `</g>`;
  });
  const ay = CH + GAP + 1;
  b += box(t, 1, ay, W - 2, AH);
  b += T(IN, ay + 32, p.toolkitAlso.title, { size: 14, weight: 700, fill: t.muted });
  for (const pl of also.pills) b += pill(IN + LW + pl.x, ay + 13 + pl.y, pl.w, pl.s);
  return svg(W, H, 'Toolkit. ' + [...p.toolkit, p.toolkitAlso].map((g) => `${g.title}: ${g.items.join(', ')}`).join('. '), b);
}

/* ------------------------------------------------------------------ certs */

export function renderCerts(t, p) {
  const W = 1000, GAP = 12, n = p.certs.length, CW = (W - (n - 1) * GAP) / n, H = 150;
  let b = '';
  p.certs.forEach((c, i) => {
    const x = 0.5 + i * (CW + GAP);
    b += `<g class="fade"${delay(i * 0.1)}>`;
    b += box(t, x, 0.5, CW - 1, H - 1);
    b += `<rect x="${r(x + 18)}" y="20" width="50" height="24" rx="12" fill="${t.pillar.delivery}" fill-opacity=".14"/>`;
    b += T(x + 43, 37, c.year, { size: 13, weight: 700, fill: t.pillar.delivery, anchor: 'middle', cls: 'mono' });
    c.title.forEach((line, j) => (b += T(x + 18, 76 + j * 20, line, { size: 15, weight: 600, fill: t.text })));
    b += T(x + 18, 128, c.issuer, { size: 13, fill: t.muted });
    b += `</g>`;
  });
  return svg(W, H, 'Credentials: ' + p.certs.map((c) => `${c.title.join(' ')}, ${c.issuer} ${c.year}`).join('; '), b);
}

/** Every graphic for one theme as [filename, svg]. */
export function renderAll(t, p, now) {
  return [
    ['hero.svg', renderHero(t, p)],
    ['kpis.svg', renderKpis(t, p)],
    ['roadmap.svg', renderRoadmap(t, p, now)],
    ['ai-work.svg', renderProjectRow(t, p.aiWork)],
    ['process.svg', renderProcess(t, p)],
    ['toolkit.svg', renderToolkit(t, p)],
    ['certs.svg', renderCerts(t, p)],
    ...p.builds.map((w) => [`${w.file}.svg`, renderWork(t, w)]),
  ];
}
