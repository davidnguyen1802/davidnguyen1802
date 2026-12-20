// The cards. Each function returns an un-rendered Card for one theme.
import { Card, charW, r, rng } from './svg.mjs';
import { pixelText } from './pixelfont.mjs';
import { icon } from './icons.mjs';
import { fmtDate, fmtNum, fmtShare, languageShares, monthName, streaks } from './data.mjs';

const FULL = 1280;
const HALF = 630;

const fit = (str, max) => (str.length > max ? str.slice(0, max - 1) + '…' : str);

function wrap(str, max, lines) {
  const out = [];
  let line = '';
  for (const word of str.split(/\s+/)) {
    if (!line) line = word;
    else if ((line + ' ' + word).length <= max) line += ' ' + word;
    else {
      out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = fit(out[lines - 1] + ' …', max).replace(/ …$/, '…');
  }
  return out.map((l) => fit(l, max));
}

/** "Less ▢▢▢▢▢ More" key, right edge at x. */
function legend(c, xRight, y, at) {
  const { sq, sub } = c.theme;
  const out = [];
  const moreW = charW(12) * 4;
  const end = xRight - moreW - 8;
  const start = end - (5 * 15 - 3);
  out.push(c.text(start - 8, y, 'Less', { size: 12, fill: sub, anchor: 'end', attrs: c.anim('fade', at, 0.4) }));
  sq.forEach((fill, i) =>
    out.push(`<rect x="${start + i * 15}" y="${y - 10}" width="12" height="12" rx="2.5" fill="${fill}"${c.anim('pop', at + 0.08 * i, 0.3)}/>`),
  );
  out.push(c.text(xRight, y, 'More', { size: 12, fill: sub, anchor: 'end', attrs: c.anim('fade', at + 0.4, 0.4) }));
  return out.join('');
}

// 1. Header ---------------------------------------------------------------
export function header({ config, theme }) {
  const W = FULL;
  const H = 420;
  const c = new Card({ id: 'header', w: W, h: H, theme, label: `${config.name}. ${config.role}. ${config.location}.` });
  const { sq } = theme;
  c.add(c.bar(`~/${config.username}`));

  const name = pixelText(config.headerName || config.name);
  const ROWS = 11;
  const pitch = Math.min(16, Math.floor((W - 64) / (name.cols + 4)));
  const size = Math.round(pitch * 0.8);
  const COLS = Math.floor((W - 64 + (pitch - size)) / pitch);
  const gridW = COLS * pitch - (pitch - size);
  const gx = (W - gridW) / 2;
  const gy = 72;
  const ox = Math.floor((COLS - name.cols) / 2);
  const oy = 2;
  const rand = rng(`header:${config.username}`);
  const rx = r(size * 0.22);

  // The random contribution graph the name grows out of.
  const base = [];
  for (let col = 0; col < COLS; col++) {
    for (let row = 0; row < ROWS; row++) {
      const p = rand();
      const lv = p < 0.5 ? 0 : p < 0.78 ? 1 : p < 0.93 ? 2 : 3;
      base.push(
        `<rect x="${r(gx + col * pitch)}" y="${gy + row * pitch}" width="${size}" height="${size}" rx="${rx}" fill="${sq[lv]}"${c.anim(
          'pop',
          0.1 + col * 0.013 + row * 0.025,
          0.35,
        )}/>`,
      );
    }
  }
  c.add(`<g>${base.join('')}</g>`);
  // As the name lights up, the random graph behind it calms down.
  c.add(
    `<rect x="${r(gx - 4)}" y="${gy - 4}" width="${r(gridW + 8)}" height="${ROWS * pitch + 8 - (pitch - size)}" fill="${theme.bg}" fill-opacity="${
      theme.mode === 'dark' ? 0.84 : 0.8
    }"${c.anim('show', 1.25, 1.1)}/>`,
  );

  // The name lights up left to right.
  const cells = [...name.cells].sort((a, b) => a.col - b.col || a.row - b.row);
  const rects = cells.map(({ col, row }) => ({
    x: r(gx + (col + ox) * pitch),
    y: gy + (row + oy) * pitch,
    at: 1.35 + col * 0.022 + row * 0.012,
  }));
  c.add(
    `<g>${rects
      .map((p) => `<rect x="${p.x}" y="${p.y}" width="${size}" height="${size}" rx="${rx}" fill="${theme.name}"${c.anim('pop', p.at, 0.35)}/>`)
      .join('')}</g>`,
  );

  // A soft light sweeps across the lit squares.
  c.defs.push(
    `<clipPath id="name">${rects.map((p) => `<rect x="${p.x}" y="${p.y}" width="${size}" height="${size}" rx="${rx}"/>`).join('')}</clipPath>`,
    `<linearGradient id="sweep" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${
      theme.mode === 'dark' ? 0.55 : 0.6
    }"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
  );
  const sx = gx + ox * pitch - 200;
  const travel = name.cols * pitch + 400;
  const a = c.pct(3.3);
  const b = c.pct(4.6);
  c.css.push(`.sweep{transform:translateX(${travel}px)}`);
  const sweepAttrs = c.rawAnim(
    'sweep',
    `@keyframes sweep{0%,${a}{transform:translateX(0)}${b},100%{transform:translateX(${travel}px)}}`,
  );
  c.add(
    `<g clip-path="url(#name)"><rect x="${r(sx)}" y="${gy + oy * pitch - 4}" width="180" height="${7 * pitch + 8}" fill="url(#sweep)"${sweepAttrs.replace(
      'class="a ',
      'class="a sweep ',
    )}/></g>`,
  );

  // Role and location.
  const textY = gy + ROWS * pitch + 64;
  c.add(c.text(gx, textY, config.role, { size: 30, weight: 700, attrs: c.anim('rise', 2.5, 0.5) }));
  c.add(
    `<rect x="${gx}" y="${textY + 26}" width="12" height="12" rx="2.5" fill="${theme.accent}"${c.anim('pop', 2.75, 0.35)}/>`,
    c.text(gx + 22, textY + 37, config.location, { size: 19, fill: theme.sub, attrs: c.anim('rise', 2.8, 0.5) }),
  );
  c.add(legend(c, W - gx, textY + 37, 3.0));
  return c;
}

// 2. Stack ------------------------------------------------------------------
// Groups (Languages, Backend, ...) down the left; each group's tools flow as
// chips (logo + name) to the right, wrapping as needed.
export function stack({ config, theme }) {
  const groups = config.stack[0]?.items ? config.stack : [{ group: 'Stack', items: config.stack }];
  const { sq, sub, border, accent } = theme;
  const labelX = 40;
  const x0 = 272;
  const xMax = FULL - 40;
  const chipH = 46;
  const rowGap = 10;
  const groupGap = 30;
  const fs = 16;
  const logo = 24;
  const chipW = (name) => Math.round(14 + logo + 10 + charW(fs) * name.length + 16);

  // Lay out first, so the card knows its height.
  let y = 74;
  const placed = groups.map((g) => {
    const chips = [];
    let x = x0;
    let rowY = y;
    for (const item of g.items) {
      const w = chipW(item.name);
      if (x > x0 && x + w > xMax) {
        x = x0;
        rowY += chipH + rowGap;
      }
      chips.push({ ...item, x, y: rowY, w });
      x += w + rowGap;
    }
    const block = { ...g, y, chips, bottom: rowY + chipH };
    y = block.bottom + groupGap;
    return block;
  });
  const H = y - groupGap + 34;
  const all = groups.flatMap((g) => g.items);
  const c = new Card({
    id: 'stack',
    w: FULL,
    h: H,
    theme,
    label: `Stack. ${groups.map((g) => `${g.group}: ${g.items.map((i) => i.name).join(', ')}`).join('. ')}.`,
  });
  c.add(c.bar(`ls ~/stack  ·  ${all.length} tools`));

  let n = 0;
  placed.forEach((g, gi) => {
    const at = 0.2 + gi * 0.2;
    if (gi > 0) {
      const ly = g.y - groupGap / 2;
      c.add(`<path d="M${labelX} ${ly}H${xMax}" stroke="${border}" stroke-width="1.5" stroke-dasharray="2 6" stroke-linecap="round" pathLength="1"${c.anim('show', at, 0.4)}/>`);
    }
    const cy = g.y + chipH / 2;
    c.add(
      `<rect x="${labelX}" y="${cy - 7}" width="14" height="14" rx="3" fill="${sq[Math.min(4, 2 + (gi % 3))]}"${c.anim('pop', at, 0.35)}/>`,
      c.text(labelX + 26, cy + 6, g.group, { size: 18, weight: 700, attrs: c.anim('fade', at + 0.05, 0.4) }),
      c.text(labelX + 26, cy + 28, `${g.items.length} tool${g.items.length === 1 ? '' : 's'}`, { size: 13, fill: sub, attrs: c.anim('fade', at + 0.1, 0.4) }),
    );
    for (const chip of g.chips) {
      c.add(
        `<g${c.anim('pop', at + 0.15 + n * 0.05, 0.35)}>`,
        `<rect x="${chip.x}" y="${chip.y}" width="${chip.w}" height="${chipH}" rx="10" fill="${sq[0]}" stroke="${border}" stroke-width="1.5"/>`,
        icon(chip.icon, chip.x + 14, chip.y + (chipH - logo) / 2, logo, accent),
        c.text(chip.x + 14 + logo + 10, chip.y + chipH / 2 + 5.5, chip.name, { size: fs }),
        `</g>`,
      );
      n++;
    }
  });
  return c;
}

// 3. Stats ------------------------------------------------------------------
export function stats({ data, theme }) {
  const t = data.totals;
  const vals = [
    ['Commits', t.commits],
    ['PRs', t.pullRequests],
    ['Issues', t.issues],
    ['Stars', t.stars],
    ['Repos', t.repos],
  ];
  const H = 420;
  const c = new Card({
    id: 'stats',
    w: HALF,
    h: H,
    theme,
    sample: data.sample,
    label: `GitHub stats${data.sample ? ' (sample data)' : ''}: ${vals.map(([k, v]) => `${fmtNum(v)} ${k.toLowerCase()}`).join(', ')}`,
  });
  const { sq, sub } = theme;
  c.add(c.bar('git stats --all-time'));
  const MAXR = 11;
  const max = Math.max(...vals.map(([, v]) => v));
  const rowsFor = (v) => (v <= 0 || max <= 0 ? 0 : Math.max(1, Math.round((Math.log10(v + 1) / Math.log10(max + 1)) * MAXR)));
  const pitch = (HALF - 80) / vals.length;
  const bottom = 334;
  vals.forEach(([label, v], i) => {
    const cx = 40 + pitch / 2 + i * pitch;
    const x = cx - 28;
    const rows = rowsFor(v);
    const t0 = 0.3 + i * 0.32;
    for (let j = 0; j < rows; j++) {
      const lv = 4 - Math.floor((j / MAXR) * 4);
      const y = bottom - (j + 1) * 20 + 4;
      c.add(
        `<g${c.anim('drop', t0 + j * 0.07, 0.4)}>${[0, 1, 2]
          .map((k) => `<rect x="${x + k * 20}" y="${y}" width="16" height="16" rx="3" fill="${sq[lv]}"/>`)
          .join('')}</g>`,
      );
    }
    if (!rows) {
      c.add([0, 1, 2].map((k) => `<rect x="${x + k * 20}" y="${bottom - 16}" width="16" height="16" rx="3" fill="${sq[0]}"/>`).join(''));
    }
    const top = bottom - Math.max(rows, 1) * 20 - 12;
    c.add(
      c.text(cx, top, fmtNum(v), { size: 22, weight: 700, anchor: 'middle', attrs: c.anim('pop', t0 + rows * 0.07 + 0.25, 0.4) }),
      c.text(cx, bottom + 32, label, { size: 15, fill: sub, anchor: 'middle', attrs: c.anim('fade', 0.2 + i * 0.1, 0.4) }),
    );
  });
  c.add(c.text(HALF - 32, H - 22, 'log scale', { size: 12, fill: sub, anchor: 'end' }));
  return c;
}

// 4. Languages --------------------------------------------------------------
export function languages({ config, data, theme }) {
  const groups = languageShares(data.languages ?? [], config.languages ?? {});
  const H = 420;
  const c = new Card({
    id: 'languages',
    w: HALF,
    h: H,
    theme,
    sample: data.sample,
    label: `Languages by bytes${data.sample ? ' (sample data)' : ''}: ${groups.map((g) => `${g.name} ${fmtShare(g)}`).join(', ')}`,
  });
  const { sq, sub } = theme;
  c.add(c.bar('languages --by-bytes'));
  const gx = 40;
  const gy = 84;
  const cell = 24;
  const pitch = 28;
  const cells = [];
  groups.forEach((g, gi) => {
    for (let k = 0; k < g.pct; k++) cells.push(g.color ?? gi);
  });
  for (let i = 0; i < 100; i++) {
    const x = gx + (i % 10) * pitch;
    const y = gy + Math.floor(i / 10) * pitch;
    c.add(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" fill="${sq[0]}"/>`);
    if (i < cells.length) {
      c.add(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" fill="${theme.langs[cells[i]]}"${c.anim('pop', 0.3 + i * 0.024, 0.3)}/>`);
    }
  }
  const lx = 352;
  groups.forEach((g, i) => {
    const y = 112 + i * (groups.length > 6 ? 38 : 42);
    const at = 0.35 + i * 0.12;
    c.add(
      `<rect x="${lx}" y="${y - 14}" width="16" height="16" rx="3.5" fill="${theme.langs[g.color ?? i]}"${c.anim('pop', at, 0.35)}/>`,
      c.text(lx + 28, y, fit(g.name, 14), { size: 16, attrs: c.anim('fade', at + 0.05, 0.4) }),
      c.text(HALF - 40, y, fmtShare(g), { size: 16, weight: 700, fill: sub, anchor: 'end', attrs: c.anim('fade', at + 0.1, 0.4) }),
    );
  });
  if (!groups.length) c.add(c.text(lx, 112, 'No language data', { size: 16, fill: sub }));
  c.add(c.text(HALF - 32, H - 22, '1 square = 1%', { size: 12, fill: sub, anchor: 'end' }));
  return c;
}

// 5. Streak -----------------------------------------------------------------
function levels(days) {
  if (days.every((d) => d.level !== undefined)) return days.map((d) => d.level);
  const nz = days.map((d) => d.count).filter((n) => n > 0).sort((a, b) => a - b);
  const q = (p) => nz[Math.floor((nz.length - 1) * p)] ?? 0;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return days.map(({ count: n }) => (n <= 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : n <= q3 ? 3 : 4));
}

export function streak({ data, theme }) {
  const days = data.calendar.days;
  const { longest, current } = streaks(days);
  const W = FULL;
  const H = 300;
  const range = days.length ? `${fmtDate(days[0].date)} – ${fmtDate(days.at(-1).date)}` : '';
  const c = new Card({
    id: 'streak',
    w: W,
    h: H,
    theme,
    sample: data.sample,
    label: `Contributions${data.sample ? ' (sample data)' : ''}: ${fmtNum(data.calendar.total)} in the past year, current streak ${current.length} days, longest streak ${longest.length} days.`,
  });
  const { sq, sub, text } = theme;
  c.add(c.bar('contributions --past-year'));

  const x0 = 78;
  const y0 = 92;
  const pitch = 16;
  const size = 13;
  const first = days.length ? new Date(days[0].date + 'T00:00:00Z').getUTCDay() : 0;
  const lv = levels(days);
  const pos = (i) => ({ col: Math.floor((i + first) / 7), row: (i + first) % 7 });

  ['Mon', 'Wed', 'Fri'].forEach((d, k) => c.add(c.text(40, y0 + (1 + k * 2) * pitch + 10, d, { size: 11, fill: sub })));
  let lastLabelCol = -4;
  days.forEach((d, i) => {
    const { col, row } = pos(i);
    if (Number(d.date.slice(8, 10)) <= 7 && row === 0 && col - lastLabelCol >= 4) {
      c.add(c.text(x0 + col * pitch, y0 - 8, monthName(d.date), { size: 11, fill: sub }));
      lastLabelCol = col;
    }
    c.add(
      `<rect x="${x0 + col * pitch}" y="${y0 + row * pitch}" width="${size}" height="${size}" rx="2.5" fill="${sq[lv[i]]}"${c.anim(
        'pop',
        0.15 + col * 0.026 + row * 0.012,
        0.3,
      )}/>`,
    );
  });

  // Light up the longest streak, one day at a time.
  if (longest.length) {
    const startIdx = days.findIndex((d) => d.date === longest.start);
    const step = Math.min(0.12, 2.4 / longest.length);
    for (let k = 0; k < longest.length; k++) {
      const { col, row } = pos(startIdx + k);
      const x = x0 + col * pitch;
      const y = y0 + row * pitch;
      c.add(
        `<g${c.anim('pop', 1.9 + k * step, 0.3)}><rect x="${x - 1.5}" y="${y - 1.5}" width="${size + 3}" height="${size + 3}" rx="4" fill="none" stroke="${theme.accent}" stroke-width="1.5" stroke-opacity=".55"/><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="2.5" fill="${theme.lit}"/></g>`,
      );
    }
  }
  const lastCol = days.length ? pos(days.length - 1).col : 52;
  const graphRight = x0 + lastCol * pitch + size;
  const ly = y0 + 7 * pitch + 30;
  c.add(legend(c, graphRight, ly, 1.6));
  c.add(
    `<rect x="${x0}" y="${ly - 11}" width="13" height="13" rx="2.5" fill="${theme.lit}" stroke="${theme.accent}" stroke-width="1.5" stroke-opacity=".55"/>`,
    c.text(x0 + 22, ly, 'Longest streak', { size: 12, fill: sub }),
  );

  // Numbers.
  const px = Math.max(graphRight + 48, 968);
  const blocks = [
    ['Total contributions', fmtNum(data.calendar.total), range],
    ['Current streak', `${current.length} day${current.length === 1 ? '' : 's'}`, current.length ? `${fmtDate(current.start)} – ${fmtDate(current.end)}` : 'No contributions yet today'],
    ['Longest streak', `${longest.length} day${longest.length === 1 ? '' : 's'}`, longest.length ? `${fmtDate(longest.start)} – ${fmtDate(longest.end)}` : '–'],
  ];
  blocks.forEach(([label, value, dates], k) => {
    const y = 76 + k * 74;
    const at = 0.5 + k * 0.25;
    c.add(
      c.text(px, y, label, { size: 13, fill: sub, attrs: c.anim('fade', at, 0.4) }),
      c.text(px, y + 28, value, { size: 24, weight: 700, fill: k === 2 ? theme.accent : text, attrs: c.anim('rise', at + 0.1, 0.45) }),
      c.text(px, y + 46, dates, { size: 12, fill: sub, attrs: c.anim('fade', at + 0.2, 0.4) }),
    );
  });
  return c;
}

// 6. Projects -----------------------------------------------------------------
export function projectsHeading({ config, theme }) {
  const H = 128;
  const n = config.projects.length;
  const c = new Card({ id: 'projects', w: FULL, h: H, theme, label: `Featured projects (${n})` });
  const { sq, sub } = theme;
  c.add(c.bar('ls ~/projects'));
  c.add(c.text(40, 96, 'Featured projects', { size: 30, weight: 700, attrs: c.anim('rise', 0.3, 0.5) }));
  const label = `${n} project${n === 1 ? '' : 's'}`;
  c.add(c.text(FULL - 40, 96, label, { size: 16, fill: sub, anchor: 'end', attrs: c.anim('fade', 0.5, 0.4) }));
  const start = 40 + charW(30) * 17 + 40;
  const end = FULL - 40 - charW(16) * label.length - 32;
  const rand = rng(`projects:${config.username}`);
  for (let x = start, i = 0; x + 12 <= end; x += 16, i++) {
    for (let row = 0; row < 2; row++) {
      const p = rand();
      const lv = p < 0.4 ? 0 : p < 0.7 ? 1 : p < 0.88 ? 2 : p < 0.97 ? 3 : 4;
      c.add(`<rect x="${x}" y="${74 + row * 16}" width="12" height="12" rx="2.5" fill="${sq[lv]}"${c.anim('pop', 0.4 + i * 0.03 + row * 0.05, 0.3)}/>`);
    }
  }
  return c;
}

export function project({ config, theme }, p, index) {
  const H = 226;
  const c = new Card({ id: `project-${index + 1}`, w: HALF, h: H, theme, label: `${p.name}: ${p.description}` });
  const { sq, sub, text, border } = theme;
  c.add(c.bar(`~/projects/${String(index + 1).padStart(2, '0')}`));

  // Mini contribution graph in the corner.
  const rand = rng(`project:${p.name}`);
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row < 3; row++) {
      const v = rand();
      const lv = v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.78 ? 2 : v < 0.93 ? 3 : 4;
      c.add(`<rect x="${HALF - 32 - 7 * 13 + 3 + col * 13}" y="${22 + row * 13}" width="10" height="10" rx="2" fill="${sq[lv]}"${c.anim('pop', 0.15 + col * 0.06 + row * 0.03, 0.3)}/>`);
    }
  }
  // Repo name with a little 2x2 mark.
  [sq[2], sq[3], sq[3], sq[4]].forEach((fill, k) =>
    c.add(`<rect x="${40 + (k % 2) * 10}" y="${58 + Math.floor(k / 2) * 10}" width="8" height="8" rx="1.5" fill="${fill}"${c.anim('pop', 0.3 + k * 0.05, 0.3)}/>`),
  );
  c.add(c.text(70, 76, fit(p.name, 30), { size: 24, weight: 700, attrs: c.anim('fade', 0.35, 0.45) }));
  wrap(p.description, 56, 3).forEach((line, l) =>
    c.add(c.text(40, 110 + l * 23, line, { size: 16, fill: sub, attrs: c.anim('rise', 0.55 + l * 0.1, 0.45) })),
  );
  // Language and tags.
  const by = 198;
  c.add(
    `<rect x="40" y="${by - 11}" width="12" height="12" rx="2.5" fill="${theme.accent}"${c.anim('pop', 0.95, 0.3)}/>`,
    c.text(60, by, p.language, { size: 14, attrs: c.anim('fade', 1.0, 0.4) }),
  );
  let x = 60 + charW(14) * p.language.length + 20;
  (p.tags ?? []).slice(0, 3).forEach((tag, k) => {
    const w = charW(13) * tag.length + 20;
    if (x + w > HALF - 36) return;
    c.add(
      `<g${c.anim('pop', 1.1 + k * 0.12, 0.35)}><rect x="${r(x)}" y="${by - 17}" width="${r(w)}" height="24" rx="6" fill="${sq[0]}" stroke="${border}" stroke-width="1.2"/>${c.text(
        x + w / 2,
        by,
        tag,
        { size: 13, fill: text, anchor: 'middle' },
      )}</g>`,
    );
    x += w + 10;
  });
  return c;
}

// 7. Links --------------------------------------------------------------------
export function link({ theme }, l, index) {
  const W = 300;
  const H = 84;
  const c = new Card({ id: `link-${index + 1}`, w: W, h: H, theme, label: `${l.label}: ${l.handle ?? l.url}` });
  const { sq, sub, border } = theme;
  c.add(
    `<g${c.anim('pop', 0.2 + index * 0.1, 0.4)}><rect x="12" y="12" width="60" height="60" rx="12" fill="${sq[0]}" stroke="${border}" stroke-width="1.2"/>${icon(
      l.icon,
      26,
      26,
      32,
      theme.accent,
    )}</g>`,
    c.text(88, 40, fit(l.label, 12), { size: 22, weight: 700, attrs: c.anim('fade', 0.4 + index * 0.1, 0.45) }),
    c.text(88, 63, fit(l.handle ?? '', 24), { size: 13, fill: sub, attrs: c.anim('fade', 0.55 + index * 0.1, 0.45) }),
  );
  // A tiny row of squares that fills in.
  for (let k = 0; k < 4; k++) {
    c.add(`<rect x="${W - 20 - (4 - k) * 9}" y="12" width="6" height="6" rx="1.2" fill="${sq[1 + k]}"${c.anim('pop', 0.7 + index * 0.1 + k * 0.08, 0.3)}/>`);
  }
  return c;
}

// 8. Footer -------------------------------------------------------------------
export function footer({ theme }) {
  const W = FULL;
  const H = 206;
  const c = new Card({ id: 'footer', w: W, h: H, theme, label: 'git push origin main: Everything up-to-date' });
  const { sq, sub, text, accent } = theme;
  c.add(c.bar('terminal'));
  const size = 22;
  const cw = charW(size);
  c.add(c.text(40, 92, '$', { size, weight: 700, fill: accent, attrs: c.anim('show', 0.2, 0.05) }));
  [...'git push origin main'].forEach((ch, i) => {
    if (ch === ' ') return;
    c.add(c.text(40 + (i + 2) * cw, 92, ch, { size, attrs: c.anim('show', 0.45 + i * 0.055, 0.05) }));
  });
  const n = 56;
  const bx = 40;
  for (let i = 0; i < n; i++) {
    const x = bx + i * 18;
    c.add(`<rect x="${x}" y="112" width="14" height="14" rx="3" fill="${sq[0]}"/>`);
    c.add(`<rect x="${x}" y="112" width="14" height="14" rx="3" fill="${sq[1 + Math.min(3, Math.floor((i / n) * 4))]}"${c.anim('pop', 1.75 + i * 0.03, 0.25)}/>`);
  }
  c.add(c.text(bx + n * 18 + 10, 125, '100%', { size: 16, weight: 700, fill: sub, attrs: c.anim('show', 3.5, 0.1) }));
  c.add(
    `<rect x="40" y="${160}" width="14" height="14" rx="3" fill="${accent}"${c.anim('pop', 3.75, 0.35)}/>`,
    c.text(66, 173, 'Everything up-to-date', { size: 20, fill: text, attrs: c.anim('fade', 3.8, 0.45) }),
  );
  return c;
}
