// Pure training calculations: history, progression, streaks and lift records.
import { addDays, diffDays, monday, isDate } from './dates.js';
import { isBaseline, isLight, isEasy, tripOn, tripInWeek, justBack } from './seasons.js';
import { TYPES, DEFAULT_PLAN, HOTEL, HOTEL_ROUNDS, canon, key, specFor, isBodyweight, repUnit, builtInNames, groupOf } from './exercises.js';

export const WEEK_TARGET = 4;

// oldest first; workouts on the same date keep their saved order
export const history = S => S.workouts.filter(w => isDate(w.date)).map((w, i) => [w, i])
  .sort((a, b) => a[0].date.localeCompare(b[0].date) || a[1] - b[1]).map(x => x[0]);

export const planFor = (S, type) => {
  const own = S.plan && Array.isArray(S.plan[type]) ? S.plan[type] : null;
  return (own || DEFAULT_PLAN[type] || []).map(canon);
};

export const setCount = w => w.ex.reduce((n, e) => n + e.sets.length, 0);

export function nextType(S) {
  const last = history(S).reverse().find(w => TYPES.includes(w.type));
  return last ? TYPES[(TYPES.indexOf(last.type) + 1) % TYPES.length] : 'push';
}

export function typicalMinutes(S) {
  const m = history(S).map(w => Number(w.mins)).filter(x => x >= 15 && x <= 180).slice(-5);
  return m.length ? Math.round(m.reduce((a, b) => a + b, 0) / m.length) : 40;
}

export const workoutsOn = (S, day) => S.workouts.filter(w => w.date === day);
export const doneThisWeek = (S, type, day) => {
  const a = monday(day), b = addDays(a, 6);
  return S.workouts.some(w => w.type === type && w.date >= a && w.date <= b);
};

/* ---- gym days and streak ---- */
export function gymDays(S, from, to) {
  return new Set(S.workouts.filter(w => w.date >= from && w.date <= to).map(w => w.date)).size;
}
export const weekTarget = (S, day) => (isEasy(monday(day)) || tripInWeek(S.trips, day) ? 2 : WEEK_TARGET);
const weekQualifies = (S, mon) => gymDays(S, mon, addDays(mon, 6)) >= (weekTarget(S, mon) === 2 ? 2 : 3);
export function streak(S, day) {
  let mon = monday(day), n = weekQualifies(S, mon) ? 1 : 0;
  for (let i = 0; i < 520; i++) {
    mon = addDays(mon, -7);
    if (!weekQualifies(S, mon)) break;
    n++;
  }
  return n;
}

/* ---- per exercise history ---- */
// one entry per workout that contains the exercise, oldest first
export function sessions(S, name) {
  const k = key(name), out = [];
  history(S).forEach(w => {
    const sets = w.ex.filter(e => key(e.n) === k).flatMap(e => e.sets);
    if (sets.length) out.push({ date: w.date, sets });
  });
  return out;
}
export const lastSets = (S, name) => { const s = sessions(S, name); return s.length ? s[s.length - 1].sets : []; };
export const heaviestSet = sets => sets.reduce((best, s) => (!best || Number(s.w) > Number(best.w) || (Number(s.w) === Number(best.w) && Number(s.r) > Number(best.r)) ? s : best), null);

const round = x => Math.round(x * 100) / 100;

// Weight to use next time and why. kind: none | up | hold | repeat | bodyweight
export function target(S, name, day, spec = specFor(name)) {
  const light = isLight(day);
  const sets = light ? 2 : spec.sets;
  const base = { sets, lo: spec.lo, hi: spec.hi, step: spec.step, w: null };
  if (isBodyweight(name)) return { ...base, kind: 'bodyweight' };
  const last = lastSets(S, name).map(s => ({ w: Number(s.w) || 0, r: Number(s.r) || 0 })).filter(s => s.w > 0);
  if (!last.length) return { ...base, kind: 'none' };
  const enough = last.filter(s => s.r >= spec.lo);
  const working = Math.max(...(enough.length ? enough : last).map(s => s.w));
  const atWeight = last.filter(s => s.w === working);
  const earned = atWeight.length >= spec.sets && atWeight.every(s => s.r >= spec.hi);
  const held = isBaseline(day) || light || !!tripOn(S.trips, day) || justBack(S.trips, day);
  if (held) return { ...base, kind: 'hold', w: working };
  if (earned && spec.step > 0) return { ...base, kind: 'up', w: round(working + spec.step) };
  return { ...base, kind: 'repeat', w: working, then: round(working + spec.step) };
}

export function targetLine(t, name) {
  const unit = repUnit(name), range = `${t.lo} to ${t.hi} ${unit}`;
  if (t.kind === 'bodyweight') return `Today: ${t.sets} sets, ${range}.`;
  const forSets = t.sets === 1 ? 'for 1 set' : t.sets === 2 ? 'for both sets' : `for all ${t.sets} sets`;
  if (t.kind === 'none') return `Today: Start light and find a weight you can ${unit === 'metres' ? 'carry' : 'lift'} for ${t.lo} to ${t.hi} ${unit}`;
  if (t.kind === 'up') return `Up to ${t.w} kg today. Aim for at least ${t.lo} ${unit}.`;
  if (t.kind === 'hold') return `Today: Repeat ${t.w} kg ${forSets}, ${range}.`;
  return `Today: ${t.w} kg ${forSets}, ${range}. Reach ${t.hi} on every set and next time goes to ${t.then}.`;
}

export const formatSet = (name, s) => (isBodyweight(name) || !Number(s.w) ? `BW×${Number(s.r) || 0}` : `${Number(s.w)}×${Number(s.r) || 0}`);

/* ---- workout in progress ---- */
let uidSeq = 0;
const uid = () => `${Date.now().toString(36)}-${(uidSeq++).toString(36)}`;

export function newExercise(S, name, day, extra) {
  const t = target(S, name, day);
  return {
    uid: uid(), n: canon(name), ns: t.sets, lo: t.lo, hi: t.hi, extra: !!extra, bw: isBodyweight(name), skipped: false,
    sets: Array.from({ length: t.sets }, () => ({ w: t.w == null ? '' : t.w, r: '', done: false }))
  };
}
export function newWorkout(S, type, day, names, extras = new Set()) {
  return { type, date: day, t0: Date.now(), cur: 0, restEnd: 0, ex: names.map(n => newExercise(S, n, day, extras.has(key(n)))) };
}
export function newHotelWorkout(day) {
  return {
    type: 'travel', date: day, t0: Date.now(), cur: 0, restEnd: 0,
    ex: HOTEL.map(h => ({
      uid: uid(), n: h.n, ns: HOTEL_ROUNDS, lo: h.lo, hi: h.hi, note: h.note || '', hotel: true, bw: true, extra: false, skipped: false,
      sets: Array.from({ length: HOTEL_ROUNDS }, () => ({ w: 0, r: '', done: false }))
    }))
  };
}
// fill fields missing from a workout started in the old app
export function upgradeActive(a) {
  if (!a) return;
  a.cur = Math.min(Math.max(Number(a.cur) || 0, 0), Math.max(a.ex.length - 1, 0));
  a.ex.forEach(e => {
    const spec = specFor(e.n);
    e.uid = e.uid || uid();
    e.sets = Array.isArray(e.sets) && e.sets.length ? e.sets : [{ w: '', r: '', done: false }];
    if (e.lo === undefined) { e.lo = spec.lo; e.hi = spec.hi; }
    if (e.bw === undefined) e.bw = isBodyweight(e.n);
  });
}

export const isFinished = e => e.sets.length > 0 && e.sets.every(s => s.done);
export const isPending = e => !e.skipped && !isFinished(e);
// next exercise still to do, looking after the current one first; -1 if none
export function nextPending(a) {
  const n = a.ex.length;
  for (let i = 1; i < n; i++) {
    const j = (a.cur + i) % n;
    if (isPending(a.ex[j])) return j;
  }
  return -1;
}
export function savedExercises(a) {
  return a.ex.map(e => ({
    n: e.n,
    sets: e.sets.filter(s => s.done && Number(s.r) > 0).map(s => ({ w: e.bw ? 0 : Number(s.w) || 0, r: Number(s.r) }))
  })).filter(e => e.sets.length);
}

/* ---- catalogue, records, weekly sets ---- */
export function catalogue(S) {
  const m = new Map();
  const add = n => { const c = canon(n); if (c && !m.has(c.toLowerCase())) m.set(c.toLowerCase(), c); };
  TYPES.forEach(t => planFor(S, t).forEach(add));
  builtInNames().forEach(add);
  S.workouts.forEach(w => w.ex.forEach(e => add(e.n)));
  Object.keys(S.groups).forEach(add);
  return [...m.values()];
}

// per exercise: a point per session (heaviest kg, or most reps for bodyweight)
export function liftRecords(S) {
  const m = new Map();
  history(S).forEach(w => {
    const inWorkout = new Map();
    w.ex.forEach(e => {
      const k = key(e.n);
      if (!e.sets.length) return;
      if (!inWorkout.has(k)) inWorkout.set(k, { n: canon(e.n), sets: [] });
      inWorkout.get(k).sets.push(...e.sets);
    });
    inWorkout.forEach((v, k) => {
      if (!m.has(k)) m.set(k, { n: v.n, key: k, all: [] });
      m.get(k).all.push({ date: w.date, sets: v.sets });
    });
  });
  return [...m.values()].map(r => {
    const byReps = isBodyweight(r.n) || r.all.every(s => s.sets.every(x => !Number(x.w)));
    const points = r.all.map(s => ({ date: s.date, v: Math.max(...s.sets.map(x => Number(byReps ? x.r : x.w) || 0)) }))
      .filter(p => p.v > 0);
    return { n: r.n, key: r.key, byReps, unit: byReps ? repUnit(r.n) : 'kg', points, best: points.length ? Math.max(...points.map(p => p.v)) : 0 };
  }).filter(r => r.points.length).sort((a, b) => b.points.length - a.points.length || a.n.localeCompare(b.n));
}

export function setsByGroup(S, from, to, groups) {
  const count = Object.fromEntries(groups.map(g => [g, 0]));
  S.workouts.filter(w => w.date >= from && w.date <= to).forEach(w => w.ex.forEach(e => { count[groupOf(e.n, S.groups)] += e.sets.length; }));
  return groups.map(g => [g, count[g]]).sort((a, b) => b[1] - a[1]);
}

export const daysSince = (a, b) => diffDays(a, b);
