// Pure weight, habit and step calculations.
import { addDays, diffDays, isDate, parse } from './dates.js';

export const FOOD = [['protein', 'Protein at every meal'], ['portions', 'Sensible portions'], ['nosnacks', 'No snacks or sugary drinks']];

const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

export const weighIns = S => Object.keys(S.days).filter(k => isDate(k) && Number(S.days[k].weight) > 0).sort()
  .map(k => ({ k, w: Number(S.days[k].weight) }));

export const avgBetween = (list, from, to) => mean(list.filter(p => p.k >= from && p.k <= to).map(p => p.w));
export const avg7 = (list, day) => avgBetween(list, addDays(day, -6), day);

// 7-day average, falling back to the week of the last weigh-in
export function currentAverage(list, day) {
  const a = avg7(list, day);
  if (a != null) return { avg: a, ago: null };
  const past = list.filter(p => p.k <= day);
  if (!past.length) return null;
  const last = past[past.length - 1];
  return { avg: avg7(list, last.k), ago: diffDays(last.k, day) };
}

// kg lost per week from a straight line through the last 28 days (negative = gaining)
export function weeklyLoss(list, day) {
  const pts = list.filter(p => p.k >= addDays(day, -27) && p.k <= day);
  if (pts.length < 4 || diffDays(pts[0].k, pts[pts.length - 1].k) < 10) return null;
  const xs = pts.map(p => diffDays(pts[0].k, p.k)), mx = mean(xs), my = mean(pts.map(p => p.w));
  let num = 0, den = 0;
  pts.forEach((p, i) => { num += (xs[i] - mx) * (p.w - my); den += (xs[i] - mx) ** 2; });
  return den ? -(num / den) * 7 : null;
}

export const seasonBaseline = (list, season) => avgBetween(list, season.start, addDays(season.start, 13));

export function whenReached(current, goal, perWeek, day) {
  const eta = parse(addDays(day, Math.ceil((current - goal) / perWeek * 7)));
  return { part: eta.getDate() <= 10 ? 'early' : eta.getDate() <= 20 ? 'mid' : 'late', month: eta.getMonth(), year: eta.getFullYear() };
}

// Which single change to suggest when weight has stalled, or null.
export function stall(S, list, day, goal) {
  if (!goal) return null;
  const now = avg7(list, day), before = avg7(list, addDays(day, -21));
  if (now == null || before == null || before - now >= 0.2 - 1e-9 || now <= goal) return null;
  const days = Array.from({ length: 21 }, (_, i) => S.days[addDays(day, -i)] || {});
  const counts = FOOD.map(([k]) => days.filter(d => d[k]).length);
  if (counts.every(c => c >= 0.7 * 21)) return 'steps';
  return FOOD[counts.indexOf(Math.min(...counts))][0];
}

export function stepRun(S, day) {
  const has = k => S.days[k] && Number(S.days[k].steps) > 0;
  let k = has(day) ? day : addDays(day, -1), n = 0;
  while (has(k)) { n++; k = addDays(k, -1); }
  return n;
}

export function weekHabits(S, from) {
  const days = Array.from({ length: 7 }, (_, i) => S.days[addDays(from, i)] || {});
  const logged = days.some(d => FOOD.some(([k]) => d[k] !== undefined));
  const steps = days.map(d => Number(d.steps)).filter(x => x > 0);
  return {
    food: logged ? days.reduce((n, d) => n + FOOD.filter(([k]) => d[k]).length, 0) : null,
    steps: steps.length ? Math.round(mean(steps)) : null
  };
}
