// Saved data: load, one-time clean-up, save and backup restore.
import { canon, isBodyweight } from './exercises.js';

export const KEY = 'winterarc.v1'; // do not rename: existing data lives here
export const SAFETY_KEY = 'winterarc.v1.before-fitdad';
const VERSION = 3; // 2: names and impossible weights, 3: rear delt fly machine entries

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);

export function defaults() {
  return { days: {}, workouts: [], weekly: {}, base: { start: {}, end: {} }, set: { wake: '06:30', steps: 8000, phase: 'auto' }, active: null, trips: [], goal: { seasons: {} }, groups: {}, checks: {} };
}

// Fill in missing fields and repair wrong shapes. Unknown fields are kept.
function shape(o) {
  const d = defaults();
  const s = Object.assign(d, o);
  s.days = isObj(s.days) ? s.days : {};
  Object.keys(s.days).forEach(k => { if (!isObj(s.days[k])) delete s.days[k]; });
  s.workouts = (Array.isArray(s.workouts) ? s.workouts : []).filter(isObj);
  s.workouts.forEach(w => {
    w.ex = (Array.isArray(w.ex) ? w.ex : []).filter(isObj);
    w.ex.forEach(e => { e.sets = (Array.isArray(e.sets) ? e.sets : []).filter(isObj); });
  });
  s.set = Object.assign(defaults().set, isObj(o.set) ? o.set : {});
  if (!(Number(s.set.steps) > 0)) s.set.steps = 8000;
  s.trips = (Array.isArray(s.trips) ? s.trips : []).filter(t => isObj(t) && typeof t.from === 'string' && typeof t.to === 'string');
  s.goal = isObj(s.goal) ? s.goal : {};
  s.goal.seasons = isObj(s.goal.seasons) ? s.goal.seasons : {};
  s.groups = isObj(s.groups) ? s.groups : {};
  s.checks = isObj(s.checks) ? s.checks : {};
  if (s.active && !(isObj(s.active) && Array.isArray(s.active.ex))) s.active = null;
  return s;
}

function cleanExercise(e) {
  e.n = canon(e.n);
  const sets = e.sets || [];
  if (isBodyweight(e.n)) { sets.forEach(x => { x.w = 0; }); return; }
  const ok = x => !(Number(x.w) > 250);
  sets.forEach((x, i) => {
    if (ok(x)) return;
    const ref = i > 0 ? sets[i - 1] : sets.slice(1).find(ok);
    if (ref && ok(ref)) x.w = ref.w;
  });
}

// Machine sets logged under the dumbbell/cable name: 20 kg or more on every set.
function moveRearDelt(e) {
  if (e.n === 'Rear Delt Fly (DB or cable)' && e.sets.length && e.sets.every(x => Number(x.w) >= 20)) e.n = 'Rear Delt Fly Machine';
}

export function cleanUp(s) {
  const from = Number(s.v) || 1;
  if (from >= VERSION) return s;
  if (from < 2) {
    s.workouts.forEach(w => w.ex.forEach(cleanExercise));
    if (s.active) s.active.ex.forEach(e => { if (isObj(e)) { e.n = canon(e.n); } });
  }
  s.workouts.forEach(w => w.ex.forEach(moveRearDelt));
  s.v = VERSION;
  return s;
}

function keepOriginal(text) {
  try { if (localStorage.getItem(SAFETY_KEY) === null) localStorage.setItem(SAFETY_KEY, text); return true; } catch (e) { return false; }
}

// Turn backup or stored text into data; throws if it is not ours.
export function parseBackup(text) {
  const o = JSON.parse(text);
  if (!isObj(o) || !isObj(o.days) || !Array.isArray(o.workouts)) throw new Error('not a backup');
  return o;
}

export function adopt(o, originalText) {
  const needsCleaning = o.v !== VERSION;
  if (needsCleaning && !keepOriginal(originalText)) return shape(o); // no safety copy, so change nothing
  return cleanUp(shape(o));
}

function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  if (raw === null) return Object.assign(defaults(), { v: VERSION });
  try {
    const o = JSON.parse(raw);
    if (!isObj(o)) throw new Error('bad data');
    const needsCleaning = o.v !== VERSION;
    const s = adopt(o, raw);
    if (needsCleaning && s.v === VERSION) localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  } catch (e) {
    try { localStorage.setItem(`${KEY}.unreadable`, raw); } catch (e2) { /* ignore */ }
    return Object.assign(defaults(), { v: VERSION });
  }
}

export const store = { S: load(), onError: () => {} };

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store.S)); } catch (e) { store.onError(); }
}
export function replaceData(s) { store.S = s; save(); }
export function erase() {
  try { localStorage.removeItem(SAFETY_KEY); } catch (e) { /* ignore */ }
  replaceData(Object.assign(defaults(), { v: VERSION }));
}
