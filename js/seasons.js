// A season starts on the first Monday of Jan, Apr, Jul or Oct and lasts 12 weeks.
// The week or two before the next one are easy weeks of the season just finished.
import { fmt, parse, addDays, diffDays, monday } from './dates.js';

export const KINDS = [
  { key: 'spring', name: 'Spring' },
  { key: 'summer', name: 'Summer' },
  { key: 'monsoon', name: 'Monsoon' },
  { key: 'winter', name: 'Winter Arc' }
];
export const SEASON_WEEKS = 12;

// index = year * 4 + quarter
export function seasonByIndex(i) {
  const year = Math.floor(i / 4), q = i - year * 4;
  const startOf = (y, quarter) => {
    const first = new Date(y, quarter * 3, 1);
    return fmt(new Date(y, quarter * 3, 1 + (8 - first.getDay()) % 7));
  };
  const start = startOf(year, q);
  const next = q === 3 ? startOf(year + 1, 0) : startOf(year, q + 1);
  return {
    index: i, q, year, start, next,
    end: addDays(start, SEASON_WEEKS * 7 - 1),
    key: KINDS[q].key,
    name: KINDS[q].name,
    id: `${year}-${KINDS[q].key}`,
    label: `${KINDS[q].name} ’${String(year).slice(-2)}`
  };
}

export function seasonOf(day) {
  const d = parse(day);
  let i = d.getFullYear() * 4 + Math.floor(d.getMonth() / 3);
  if (day < seasonByIndex(i).start) i -= 1;
  return seasonByIndex(i);
}

export const weekNumber = day => Math.floor(diffDays(seasonOf(day).start, day) / 7) + 1;
export const isEasy = day => weekNumber(day) > SEASON_WEEKS;
export const isLight = day => weekNumber(day) >= SEASON_WEEKS; // week 12 and easy weeks
export const isBaseline = day => weekNumber(day) <= 2;

export const tripOn = (trips, day) => trips.find(t => t.from <= day && day <= t.to) || null;
export const tripInWeek = (trips, day) => {
  const a = monday(day), b = addDays(a, 6);
  return trips.some(t => t.from <= b && t.to >= a);
};
export const justBack = (trips, day) => trips.some(t => day > t.to && diffDays(t.to, day) <= 7);
