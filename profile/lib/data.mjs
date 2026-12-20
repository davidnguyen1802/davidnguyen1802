// Loads profile/data/github.json (written by fetch.mjs). When it's missing,
// returns clearly-flagged sample data so the cards still render.
import { existsSync, readFileSync } from 'node:fs';
import { rng } from './svg.mjs';

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

export function loadData(file, config) {
  if (existsSync(file)) {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    return { ...data, sample: false };
  }
  return sampleData(config);
}

function sampleData(config) {
  const rand = rng(`sample:${config.username}`);
  const end = Date.UTC(2026, 0, 1); // fixed, so sample cards never change
  const days = [];
  for (let i = 364; i >= 0; i--) {
    const t = end - i * DAY;
    const weekday = new Date(t).getUTCDay();
    const active = rand() < (weekday === 0 || weekday === 6 ? 0.25 : 0.6);
    days.push({ date: iso(t), count: active ? 1 + Math.floor(rand() ** 2 * 12) : 0 });
  }
  return {
    sample: true,
    login: config.username,
    totals: { commits: 640, pullRequests: 38, issues: 12, stars: 9, repos: 24, followers: 15 },
    calendar: { total: days.reduce((s, d) => s + d.count, 0), days },
    languages: [
      { name: 'Java', size: 600 },
      { name: 'TypeScript', size: 200 },
      { name: 'C++', size: 100 },
      { name: 'Python', size: 60 },
      { name: 'HTML', size: 40 },
    ],
  };
}

/** Runs of consecutive days with contributions. */
export function streaks(days) {
  let longest = { length: 0 };
  let run = null;
  for (const d of days) {
    if (d.count > 0) {
      run = run ? { ...run, end: d.date, length: run.length + 1 } : { start: d.date, end: d.date, length: 1 };
      if (run.length >= longest.length) longest = run; // ties: most recent
    } else run = null;
  }
  // Current streak: today may still be empty, so it may end yesterday.
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let current = { length: 0 };
  for (let j = i; j >= 0 && days[j].count > 0; j--) {
    current = { start: days[j].date, end: days[i].date, length: i - j + 1 };
  }
  return { longest, current };
}

/**
 * Whole-number percentages (largest remainder) for the top `top` languages,
 * plus "Other". `share` is the exact percentage; a language under 0.5% gets
 * pct 0 (no squares) but stays in the list so the key can show it.
 */
export function languageShares(languages, { top = 5, ignore = [], order = [] } = {}) {
  // Colours follow size (biggest gets the strongest shade), not position.
  const groups = shares(languages, top, ignore).map((g, i) => ({ ...g, color: i }));
  // Display order: languages named in `order` first (in that order), then the
  // rest by size, "Other" last. Which languages make the top N is still by size.
  const rank = (g) => (g.name === 'Other' ? Infinity : order.includes(g.name) ? order.indexOf(g.name) - order.length : 0);
  return groups.map((g, i) => [g, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([g]) => g);
}

function shares(languages, top, ignore) {
  const list = languages.filter((l) => !ignore.includes(l.name) && l.size > 0);
  const total = list.reduce((s, l) => s + l.size, 0);
  if (!total) return [];
  const groups = list.slice(0, top).map((l) => ({ name: l.name, size: l.size }));
  const rest = list.slice(top).reduce((s, l) => s + l.size, 0);
  if (rest) groups.push({ name: 'Other', size: rest });
  const raw = groups.map((g) => (g.size / total) * 100);
  const pct = raw.map(Math.floor);
  let left = 100 - pct.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => [v - Math.floor(v), i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (left > 0) {
        pct[i]++;
        left--;
      }
    });
  return groups.map((g, i) => ({ ...g, pct: pct[i], share: raw[i] }));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthName = (date) => MONTHS[Number(date.slice(5, 7)) - 1];
export const fmtDate = (date) => `${monthName(date)} ${Number(date.slice(8, 10))}, ${date.slice(0, 4)}`;
/** "84%" when it has squares, else "0.4%" or "<0.1%". */
export const fmtShare = (g) => (g.pct > 0 ? `${g.pct}%` : g.share < 0.1 ? '<0.1%' : `${g.share.toFixed(1)}%`);
export const fmtNum = (n) => Number(n).toLocaleString('en-US');
