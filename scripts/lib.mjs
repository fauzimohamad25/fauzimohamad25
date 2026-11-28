// Pure renderers for the profile SVGs. build.mjs does the I/O.

export const C = {
  bg: '#0b0e14',
  panel: '#11151e',
  line: '#1e2532',
  idle: '#161b26',
  text: '#e6edf3',
  muted: '#8b96a8',
  dim: '#5b6578',
  amber: '#f5a524',
  teal: '#2dd4bf',
  violet: '#a78bfa',
  sky: '#60a5fa',
  slate: '#94a3b8',
  red: '#f87171',
  green: '#4ade80',
};

export const KIND = {
  ai: { color: C.teal, label: 'AI data' },
  pm: { color: C.amber, label: 'production & PM' },
  music: { color: C.violet, label: 'music' },
  edu: { color: C.sky, label: 'education' },
  admin: { color: C.slate, label: 'admin' },
};

const FONTS = `
  .mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace}
  .sans{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** "2025-01" -> months since year 0, fractional days allowed via Date input. */
export const monthNum = (v) => {
  if (v instanceof Date) return v.getUTCFullYear() * 12 + v.getUTCMonth() + (v.getUTCDate() - 1) / 31;
  const [y, m] = v.split('-').map(Number);
  return y * 12 + (m - 1);
};

export const fmtMonth = (v) => {
  const [y, m] = v.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

/** GitHub-style 0..4 intensity. */
export const level = (count, max) => (count <= 0 || max <= 0 ? 0 : Math.min(4, Math.ceil((count / max) * 4)));

/** days: [{date:'YYYY-MM-DD', count}] ascending. Today with 0 does not break the current streak. */
export function streaks(days) {
  let longest = 0, run = 0, active = 0;
  for (const d of days) {
    if (d.count > 0) { run++; active++; longest = Math.max(longest, run); } else run = 0;
  }
  let current = 0;
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  for (; i >= 0 && days[i].count > 0; i--) current++;
  return { current, longest, active };
}

/** Deterministic pseudo-random in [0,1) so the clip waveforms never change between runs. */
const rand = (seed) => {
  let t = seed + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const chrome = (w, title, right = '') => `
  <rect width="${w}" height="44" rx="16" fill="${C.panel}"/>
  <rect y="28" width="${w}" height="16" fill="${C.panel}"/>
  <line x1="0" y1="44" x2="${w}" y2="44" stroke="${C.line}"/>
  <circle cx="26" cy="22" r="6" fill="#ff5f57"/><circle cx="46" cy="22" r="6" fill="#febc2e"/><circle cx="66" cy="22" r="6" fill="#28c840"/>
  <text x="${w / 2}" y="27" text-anchor="middle" class="mono" font-size="14" fill="${C.muted}">${esc(title)}</text>
  <text x="${w - 24}" y="27" text-anchor="end" class="mono" font-size="13" fill="${C.dim}">${esc(right)}</text>`;

const frame = (w, h, title, body, css = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
<title id="t">${esc(title)}</title>
<style>${FONTS}${css}</style>
<rect width="${w}" height="${h}" rx="16" fill="${C.bg}"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="16" fill="none" stroke="${C.line}"/>
${body}
</svg>
`;

/* ---------------------------------------------------------------- timeline */

export function renderTimeline(career, now) {
  const W = 1200, LANE = 50, TOP = 120, HEAD_W = 330, X0 = 360, X1 = 1168;
  const lanes = career.lanes;
  const H = TOP + lanes.length * LANE + 64;
  const m0 = monthNum(career.rangeStart), m1 = monthNum(career.rangeEnd);
  const x = (m) => X0 + ((m - m0) / (m1 - m0)) * (X1 - X0);
  const nowM = monthNum(now);
  const nowX = x(nowM);
  let b = chrome(W, 'arrangement · career.prj', `${lanes.length} tracks · 120 BPM`);

  // ruler: a tick per quarter, a label per year
  b += `<rect x="${X0 - 8}" y="60" width="${X1 - X0 + 16}" height="40" rx="6" fill="${C.panel}"/>`;
  for (let m = Math.ceil(m0 / 3) * 3; m <= m1; m += 3) {
    const yr = m % 12 === 0;
    b += `<line x1="${x(m)}" y1="${yr ? 66 : 84}" x2="${x(m)}" y2="96" stroke="${yr ? C.muted : C.dim}" stroke-width="${yr ? 1.2 : 1}"/>`;
    if (yr && m < m1) b += `<text x="${x(m) + 6}" y="80" class="mono" font-size="13" fill="${C.muted}">${m / 12}</text>`;
  }
  b += `<text x="${HEAD_W}" y="85" text-anchor="end" class="mono" font-size="13" fill="${C.dim}">TRACK</text>`;

  lanes.forEach((l, i) => {
    const y = TOP + i * LANE;
    const k = KIND[l.kind];
    const end = l.end ? monthNum(l.end) + 1 : nowM;
    const cx = x(monthNum(l.start)), cw = Math.max(6, x(end) - cx);
    const dates = `${fmtMonth(l.start)} – ${l.end ? fmtMonth(l.end) : 'now'}`;
    b += `<rect x="20" y="${y + 4}" width="${W - 40}" height="${LANE - 8}" rx="8" fill="${i % 2 ? 'none' : C.panel}" opacity="0.6"/>`;
    b += `<rect x="30" y="${y + 12}" width="4" height="${LANE - 24}" rx="2" fill="${k.color}"/>`;
    b += `<text x="46" y="${y + 24}" class="sans" font-size="15" font-weight="600" fill="${C.text}">${esc(l.role)}</text>`;
    b += `<text x="46" y="${y + 41}" class="sans" font-size="13" fill="${C.muted}">${esc(l.org)}</text>`;
    // clip with a baked waveform
    b += `<g><rect x="${cx}" y="${y + 10}" width="${cw}" height="${LANE - 20}" rx="6" fill="${k.color}" fill-opacity="0.22" stroke="${k.color}" stroke-opacity="0.9"/>`;
    const bars = Math.floor((cw - 8) / 4);
    for (let j = 0; j < bars; j++) {
      const h = 4 + rand(i * 997 + j) * (LANE - 30);
      b += `<rect x="${(cx + 4 + j * 4).toFixed(1)}" y="${(y + LANE / 2 - h / 2).toFixed(1)}" width="2" height="${h.toFixed(1)}" fill="${k.color}" fill-opacity="0.45"/>`;
    }
    b += `</g>`;
    if (cw >= 170) {
      b += `<text x="${cx + 10}" y="${y + LANE / 2 + 5}" class="mono" font-size="13" font-weight="600" fill="${C.text}" stroke="${C.bg}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${esc(dates)}</text>`;
    } else {
      b += `<text x="${cx - 10}" y="${y + LANE / 2 + 5}" text-anchor="end" class="mono" font-size="13" fill="${k.color}">${esc(dates)}</text>`;
    }
  });

  const bottom = TOP + lanes.length * LANE;
  b += `<g class="ph"><line x1="${nowX}" y1="62" x2="${nowX}" y2="${bottom}" stroke="${C.red}" stroke-width="2"/>
  <path d="M${nowX - 7} 60 h14 l-7 9 z" fill="${C.red}"/></g>
  <text x="${nowX - 10}" y="${bottom + 22}" text-anchor="end" class="mono" font-size="13" fill="${C.red}">▶ NOW</text>`;

  let lx = 30;
  for (const k of Object.values(KIND)) {
    b += `<rect x="${lx}" y="${H - 34}" width="12" height="12" rx="3" fill="${k.color}"/><text x="${lx + 20}" y="${H - 23}" class="mono" font-size="13" fill="${C.muted}">${esc(k.label)}</text>`;
    lx += 40 + k.label.length * 8;
  }
  return frame(W, H, 'Career arrangement view: each track is a role, clips show when I held it', b,
    `.ph{animation:pulse 2.4s ease-in-out infinite}@keyframes pulse{50%{opacity:.45}}`);
}

/* --------------------------------------------------------------- sequencer */

export function renderSequencer({ weeks, total }, date) {
  const W = 1200, CELL = 15, GAP = 4, STEP = CELL + GAP, X0 = 120, Y0 = 118, D = 10;
  const cols = weeks.length;
  const gridW = cols * STEP - GAP;
  const H = Y0 + 7 * STEP + 120;
  const days = weeks.flat();
  const max = Math.max(0, ...days.map((d) => d.count));
  const st = streaks(days);
  const LV = [C.idle, '#5a3a0c', '#9a610f', '#e0921a', '#ffc861'];

  let b = chrome(W, 'step-sequencer · contributions.mid', `last sync ${date}`);
  b += `<text x="40" y="78" class="mono" font-size="14" fill="${C.text}">PLAYING · ${cols} bars · 1 step = 1 day · lit pad = a day with commits</text>`;

  let lastMonth = -1, lastCol = -9;
  weeks.forEach((w, c) => {
    const mo = Number(w[0].date.slice(5, 7)) - 1;
    if (mo !== lastMonth && c - lastCol >= 3) {
      b += `<text x="${X0 + c * STEP}" y="${Y0 - 12}" class="mono" font-size="13" fill="${C.muted}">${MONTHS[mo]}</text>`;
      lastCol = c;
    }
    lastMonth = mo;
    if (c % 4 === 0) b += `<line x1="${X0 + c * STEP - GAP / 2}" y1="${Y0 - 4}" x2="${X0 + c * STEP - GAP / 2}" y2="${Y0 + 7 * STEP}" stroke="${C.line}"/>`;
  });
  ['Mon', 'Wed', 'Fri'].forEach((d, i) => {
    b += `<text x="${X0 - 14}" y="${Y0 + (1 + i * 2) * STEP + 12}" text-anchor="end" class="mono" font-size="13" fill="${C.muted}">${d}</text>`;
  });

  weeks.forEach((w, c) => {
    for (const d of w) {
      const lv = level(d.count, max);
      const px = X0 + c * STEP, py = Y0 + d.weekday * STEP;
      b += `<rect x="${px}" y="${py}" width="${CELL}" height="${CELL}" rx="3" fill="${LV[lv]}"${lv ? '' : ` stroke="${C.line}"`}><title>${d.date}: ${d.count} contribution${d.count === 1 ? '' : 's'}</title></rect>`;
      if (lv) {
        const delay = ((c * STEP) / (gridW - CELL)) * D; // when the sweeping playhead reaches this column
        b += `<rect x="${px - 2}" y="${py - 2}" width="${CELL + 4}" height="${CELL + 4}" rx="4" fill="#fff6e0" class="hit" style="animation-delay:${delay.toFixed(2)}s"/>`;
      }
    }
  });
  b += `<rect class="head" x="${X0 - 3}" y="${Y0 - 6}" width="${CELL + 6}" height="${7 * STEP + 8}" rx="4" fill="${C.teal}" fill-opacity="0.18" stroke="${C.teal}" stroke-opacity="0.8"/>`;

  const fy = Y0 + 7 * STEP + 26;
  b += `<line x1="40" y1="${fy - 6}" x2="${W - 40}" y2="${fy - 6}" stroke="${C.line}"/>`;
  const stats = [
    ['steps triggered', total, C.amber],
    ['active days', st.active, C.teal],
    ['longest streak', `${st.longest}d`, C.violet],
    ['current streak', `${st.current}d`, C.green],
  ];
  stats.forEach(([k, v, col], i) => {
    const sx = 40 + i * 230;
    b += `<text x="${sx}" y="${fy + 22}" class="mono" font-size="13" fill="${C.muted}">${k}</text><text x="${sx}" y="${fy + 56}" class="mono" font-size="30" font-weight="700" fill="${col}">${v}</text>`;
  });
  LV.forEach((c, i) => {
    b += `<rect x="${W - 190 + i * 22}" y="${fy + 40}" width="15" height="15" rx="3" fill="${c}"${i ? '' : ` stroke="${C.line}"`}/>`;
  });
  b += `<text x="${W - 200}" y="${fy + 52}" text-anchor="end" class="mono" font-size="13" fill="${C.dim}">less</text><text x="${W - 70}" y="${fy + 52}" class="mono" font-size="13" fill="${C.dim}">more</text>`;

  return frame(W, H, `Contribution step sequencer: ${total} contributions in the last year`, b, `
  .head{animation:sweep ${D}s linear infinite}
  @keyframes sweep{to{transform:translateX(${gridW - CELL}px)}}
  .hit{opacity:0;animation:hit ${D}s linear infinite}
  @keyframes hit{0%{opacity:.95}6%{opacity:0}100%{opacity:0}}`);
}

/* -------------------------------------------------------------- master bus */

export function renderMasterBus({ repos, total, stars, forks, langs, days }, login, date) {
  const W = 1200, H = 420;
  const st = streaks(days);
  let b = chrome(W, `master-bus --report @${login} --period 365d`, 'post-fader');

  b += `<rect x="40" y="70" width="4" height="18" fill="${C.teal}"/><text x="54" y="85" class="mono" font-size="15" font-weight="700" fill="${C.teal}">ACTIVITY</text>`;
  const cells = [
    ['public repos', repos, C.teal], ['contributions / 1y', total, C.green],
    ['active days / 1y', st.active, C.violet], ['current streak', `${st.current}d`, C.amber],
    ['stars', stars, C.text], ['forks', forks, C.text],
  ];
  cells.forEach(([k, v, col], i) => {
    const cx = 54 + (i % 2) * 230, cy = 125 + Math.floor(i / 2) * 82;
    b += `<text x="${cx}" y="${cy}" class="mono" font-size="14" fill="${C.muted}">${k}</text><text x="${cx}" y="${cy + 38}" class="mono" font-size="34" font-weight="700" fill="${col}">${v}</text>`;
  });
  b += `<line x1="540" y1="70" x2="540" y2="${H - 60}" stroke="${C.line}"/>`;

  b += `<rect x="580" y="70" width="4" height="18" fill="${C.violet}"/><text x="594" y="85" class="mono" font-size="15" font-weight="700" fill="${C.violet}">LANGUAGE MIX</text>`;
  const MB = 330, MH = 190, SW = 22;
  const strips = [...langs.slice(0, 6), { name: 'MASTER', pct: 100, color: C.text, master: true }];
  const gap = Math.min(86, (W - 620) / strips.length);
  strips.forEach((l, i) => {
    const sx = 600 + i * gap;
    const fh = Math.max(3, (l.pct / 100) * MH);
    b += `<rect x="${sx}" y="${MB - MH}" width="${SW}" height="${MH}" rx="4" fill="${C.idle}" stroke="${C.line}"/>`;
    for (let t = 1; t < 10; t++) b += `<line x1="${sx + SW + 4}" y1="${MB - (MH * t) / 10}" x2="${sx + SW + 9}" y2="${MB - (MH * t) / 10}" stroke="${C.line}"/>`;
    b += `<rect class="${l.master ? 'vu' : ''}" x="${sx + 3}" y="${(MB - fh).toFixed(1)}" width="${SW - 6}" height="${fh.toFixed(1)}" rx="2" fill="${l.master ? 'url(#vu)' : l.color}"/>`;
    b += `<text x="${sx + SW / 2}" y="${MB - MH - 12}" text-anchor="middle" class="mono" font-size="13" fill="${C.text}">${l.master ? '0 dB' : `${l.pct.toFixed(1)}%`}</text>`;
    b += `<text x="${sx + SW / 2}" y="${MB + 24}" text-anchor="middle" class="mono" font-size="13" fill="${l.master ? C.text : C.muted}">${esc(l.name.length > 10 ? l.name.slice(0, 9) + '…' : l.name)}</text>`;
  });
  if (!langs.length) b += `<text x="600" y="${MB - 80}" class="mono" font-size="14" fill="${C.dim}">no public code yet</text>`;

  b += `<defs><linearGradient id="vu" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${C.green}"/><stop offset=".7" stop-color="${C.amber}"/><stop offset="1" stop-color="${C.red}"/></linearGradient></defs>`;
  b += `<text x="40" y="${H - 26}" class="mono" font-size="13" fill="${C.dim}">status: <tspan fill="${C.green}">NOMINAL</tspan> · generated ${date} · excludes forks &amp; private repos · refreshed daily by GitHub Actions</text>`;

  return frame(W, H, `Master bus report for @${login}: ${repos} public repos, ${total} contributions in the last year`, b, `
  .vu{transform-box:fill-box;transform-origin:bottom;animation:vu 1.6s ease-in-out infinite alternate}
  @keyframes vu{0%{transform:scaleY(.55)}40%{transform:scaleY(.9)}70%{transform:scaleY(.7)}100%{transform:scaleY(1)}}`);
}

/** Sum language bytes across repos -> [{name,color,pct}] sorted desc. */
export function languageMix(repoNodes) {
  const by = new Map();
  for (const r of repoNodes)
    for (const e of r.languages.edges) {
      const cur = by.get(e.node.name) ?? { name: e.node.name, color: e.node.color ?? C.slate, size: 0 };
      cur.size += e.size;
      by.set(e.node.name, cur);
    }
  const all = [...by.values()].sort((a, b) => b.size - a.size);
  const sum = all.reduce((s, l) => s + l.size, 0) || 1;
  return all.map((l) => ({ name: l.name, color: l.color, pct: (l.size / sum) * 100 }));
}
