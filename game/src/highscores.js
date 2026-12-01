// The high-score table: the top eight runs kept in this browser, seeded with house scores so a
// first visit already has something to beat.
import { SCORES_KEY } from './config.js';

const HOUSE = [
  { name: 'VEX', score: 8000000, wave: 30 }, { name: 'ORA', score: 5000000, wave: 24 }, { name: 'KIP', score: 3000000, wave: 20 },
  { name: 'NYX', score: 1500000, wave: 16 }, { name: 'SOL', score: 800000, wave: 12 }, { name: 'ROO', score: 400000, wave: 9 },
  { name: 'ELM', score: 150000, wave: 6 }, { name: 'ASH', score: 50000, wave: 3 },
];

export function loadScores() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(SCORES_KEY) ?? 'null');
    if (Array.isArray(saved) && saved.length) return saved.slice(0, 8);
  } catch {
    // Storage off or corrupt: fall back to the house table.
  }
  return HOUSE.map((row) => ({ ...row }));
}

/** Insert a run; returns the new table and the run's place (-1 when it did not make the table). */
export function recordScore(table, run, persist = true) {
  const rows = [...table, { ...run, fresh: true }].sort((a, b) => b.score - a.score).slice(0, 8);
  const place = rows.findIndex((r) => r.fresh);
  const clean = rows.map(({ fresh, ...r }) => r);
  if (persist) {
    try {
      window.localStorage.setItem(SCORES_KEY, JSON.stringify(clean));
    } catch {
      // Storage off: the table lasts this visit only.
    }
  }
  return { table: clean, place };
}
