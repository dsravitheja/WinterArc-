// Rendering, events, timers and app shell.
import { store, save, replaceData, adopt, parseBackup, erase } from './store.js';
import { ui } from './ui.js';
import { today, addDays } from './dates.js';
import { seasonOf } from './seasons.js';
import { TYPES, GROUPS, canon, key } from './exercises.js';
import { newExercise, newWorkout, newHotelWorkout, upgradeActive, nextType, planFor, savedExercises, isFinished, nextPending, catalogue } from './training.js';
import { morph } from './dom.js';
import { todayView } from './views/today.js';
import { workoutView, addView, chooseState, chosen, elapsedMinutes } from './views/workout.js';
import { progressView } from './views/progress.js';
import { seasonView } from './views/season.js';
import { travelView, travelForm, currentTrip } from './views/travel.js';
import { settingsView } from './views/settings.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const restbar = $('#restbar');
const REST_SECONDS = 90;
let shownDay = today();

/* ---------- rendering ---------- */
function applySeason() {
  const season = seasonOf(today());
  const root = document.documentElement;
  if (root.dataset.season !== season.key) root.dataset.season = season.key;
  const meta = $('meta[name="theme-color"]');
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  if (bg && meta.content !== bg) meta.content = bg;
}

function render() {
  applySeason();
  const screens = { add: addView, travel: travelView, settings: settingsView };
  const tabs = { today: todayView, workout: workoutView, progress: progressView, season: seasonView };
  const name = ui.screen || ui.tab;
  const next = document.createElement('div');
  next.innerHTML = `<main data-key="${name}">${(ui.screen ? screens[ui.screen] : tabs[ui.tab])()}</main>`;
  morph(app, next);
  document.querySelectorAll('nav [data-tab]').forEach(b => {
    if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  tick();
}

function go(tab, screen = null) {
  ui.tab = tab;
  ui.screen = screen;
  render();
  window.scrollTo(0, 0);
}

let toastTimer;
function toast(message) {
  const t = $('#toast');
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.remove('show'); t.textContent = ''; }, 2600);
}
store.onError = () => toast('Could not save on this device');

/* ---------- wake lock, sound, rest timer ---------- */
let wakeLock = null, audio = null;
async function keepAwake() {
  try {
    if ('wakeLock' in navigator && store.S.active && !wakeLock && !document.hidden) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) { /* not allowed right now */ }
}
function allowSleep() { try { if (wakeLock) wakeLock.release(); } catch (e) { /* ignore */ } wakeLock = null; }
function primeAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch (e) { /* no sound */ }
}
function beep() {
  try { if (navigator.vibrate) navigator.vibrate(200); } catch (e) { /* ignore */ }
  try {
    primeAudio();
    const o = audio.createOscillator(), g = audio.createGain();
    o.connect(g); g.connect(audio.destination);
    o.frequency.value = 880; g.gain.value = 0.15;
    o.start(); o.stop(audio.currentTime + 0.35);
  } catch (e) { /* no sound */ }
}

function tick() {
  const a = store.S.active;
  let left = 0;
  if (a && a.restEnd) {
    left = Math.ceil((a.restEnd - Date.now()) / 1000);
    if (left <= 0) {
      const late = Date.now() - a.restEnd;
      a.restEnd = 0;
      save();
      if (late < 5000) beep();
    }
  }
  restbar.hidden = !(left > 0);
  document.body.classList.toggle('resting', left > 0);
  if (left > 0) $('#rest').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const el = $('#elapsed');
  if (el && a) el.textContent = elapsedMinutes(a);
}

function checkDate() {
  if (today() === shownDay) return false;
  shownDay = today();
  ui.day = null;
  ui.travel = null;
  if (ui.screen === 'add' && ui.add.from === 'choose') ui.screen = null;
  render();
  return true;
}

/* ---------- workout ---------- */
function begin(workout) {
  store.S.active = workout;
  save();
  chooseState().date = null;
  keepAwake();
  go('workout');
}
const active = () => store.S.active;
const current = () => active().ex[active().cur];
function changed() { save(); render(); }

function openExercise(i) {
  const a = active();
  a.cur = i;
  a.ex[i].skipped = false;
  changed();
  window.scrollTo(0, 0);
}

function finish() {
  const S = store.S, a = S.active;
  const ex = savedExercises(a);
  if (!ex.length) return toast('Mark at least one set as done first');
  let mins = Math.max(1, Math.round((Date.now() - a.t0) / 60000));
  if (Date.now() - a.t0 > 180 * 60000) {
    const answer = prompt('This workout was open for more than 3 hours. How many minutes did it really take? (1 to 180)', '40');
    if (answer === null) return;
    mins = Math.round(Number(answer));
    if (!(mins >= 1 && mins <= 180)) return toast('Enter minutes from 1 to 180');
  }
  S.workouts.push({ id: Date.now(), date: a.date, type: a.type, mins, ex });
  S.active = null;
  save();
  allowSleep();
  ui.day = null;
  go('today');
  toast('Workout saved');
}

/* ---------- backup ---------- */
function restore(text) {
  let data;
  try { data = parseBackup(text); } catch (e) { return toast('That is not a valid backup. Nothing was changed.'); }
  if (!confirm('Replace the data on this device with this backup?')) return;
  const s = adopt(data, text);
  upgradeActive(s.active);
  replaceData(s);
  const box = $('#paste');
  if (box) box.value = '';
  render();
  toast('Backup restored');
}
function download() {
  const blob = new Blob([JSON.stringify(store.S, null, 1)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `fitdad-${today()}.json`;
  document.body.appendChild(link);
  link.click();
  setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
}
function copy() {
  const text = JSON.stringify(store.S);
  const fallback = () => {
    const box = document.createElement('textarea');
    box.value = text;
    document.body.appendChild(box);
    box.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* ignore */ }
    box.remove();
    toast(ok ? 'Backup copied' : 'Copy failed. Download the file instead.');
  };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Backup copied'), fallback);
  else fallback();
}

function editPlan(type, change) {
  const S = store.S;
  S.plan = S.plan || {};
  const list = planFor(S, type);
  change(list);
  S.plan[type] = list;
  changed();
}

/* ---------- click actions ---------- */
const ACTIONS = {
  tab: el => { ui.historyShown = 10; if (el.dataset.tab === 'today') ui.day = null; go(el.dataset.tab); },
  day: el => {
    const next = addDays(ui.day || today(), Number(el.dataset.v));
    ui.day = next >= today() ? null : next;
    render();
  },
  'back-today': () => { ui.day = null; render(); },
  food: el => {
    const day = ui.day || today(), d = store.S.days[day] || (store.S.days[day] = {});
    d[el.dataset.k] = !d[el.dataset.k];
    changed();
  },
  travel: () => { ui.travel = null; go('today', 'travel'); },
  settings: () => go('season', 'settings'),
  close: () => {
    if (ui.screen === 'add' && TYPES.includes(ui.add.from)) { ui.screen = 'settings'; render(); return; }
    go(ui.tab);
  },
  resume: () => go('workout'),
  change: () => go('workout'),
  'start-next': () => {
    const S = store.S, type = nextType(S);
    begin(newWorkout(S, type, today(), planFor(S, type)));
  },
  'start-hotel': () => begin(newHotelWorkout(today())),
  'pick-type': el => { const c = chooseState(); c.type = el.dataset.v; c.off = new Set(); render(); },
  'toggle-ex': el => {
    const off = chooseState().off, k = key(el.dataset.n);
    if (!off.delete(k)) off.add(k);
    render();
  },
  'start-chosen': () => {
    const pick = chosen();
    if (pick.names.length) begin(newWorkout(store.S, pick.type, today(), pick.names, pick.extras));
  },
  'more-history': () => { ui.historyShown += 10; render(); },
  'delete-workout': el => {
    if (!confirm('Delete this workout?')) return;
    store.S.workouts = store.S.workouts.filter(w => String(w.id) !== el.dataset.id);
    changed();
  },

  'set-done': el => {
    const e = current(), j = Number(el.dataset.j), s = e.sets[j];
    primeAudio();
    keepAwake();
    if (!s.done && !(Number(s.r) > 0)) {
      const reps = app.querySelector(`[data-set="r"][data-j="${j}"]`);
      if (reps) reps.focus();
      return toast('Enter reps first');
    }
    s.done = !s.done;
    if (s.done) { e.skipped = false; active().restEnd = Date.now() + REST_SECONDS * 1000; }
    changed();
  },
  'add-set': () => {
    const e = current(), last = e.sets[e.sets.length - 1];
    e.sets.push({ w: last ? last.w : '', r: '', done: false });
    changed();
  },
  'remove-set': () => {
    const e = current();
    if (e.sets.length <= 1) return;
    if (e.sets[e.sets.length - 1].done && !confirm('This set is marked done. Remove it?')) return;
    e.sets.pop();
    changed();
  },
  skip: () => {
    current().skipped = true;
    const next = nextPending(active());
    if (next >= 0) openExercise(next);
    else changed();
  },
  'next-ex': () => { const next = nextPending(active()); if (next >= 0) openExercise(next); },
  'open-ex': el => openExercise(Number(el.dataset.i)),
  finish,
  discard: () => {
    if (!confirm('Discard this workout?')) return;
    store.S.active = null;
    allowSleep();
    changed();
    window.scrollTo(0, 0);
  },
  'rest-add': () => { const a = active(); if (a) { a.restEnd = Math.max(a.restEnd || 0, Date.now()) + 30000; save(); tick(); } },
  'rest-skip': () => { const a = active(); if (a) { a.restEnd = 0; save(); tick(); } },

  'open-add': el => {
    const from = el.dataset.v;
    ui.add = { from, q: '', group: 'Legs', picked: [] };
    go(TYPES.includes(from) ? 'season' : 'workout', 'add');
  },
  group: el => { ui.add.group = el.dataset.v; ui.add.q = ''; const box = $('#search'); if (box) box.value = ''; render(); },
  'pick-ex': el => {
    const k = key(el.dataset.n), i = ui.add.picked.findIndex(n => key(n) === k);
    if (i >= 0) ui.add.picked.splice(i, 1);
    else ui.add.picked.push(el.dataset.n);
    render();
  },
  'create-ex': () => {
    const name = canon(ui.add.q).slice(0, 60);
    if (!name || !GROUPS.includes(ui.add.group)) return;
    if (!catalogue(store.S).some(n => key(n) === key(name))) store.S.groups[name] = ui.add.group;
    ui.add.picked.push(name);
    ui.add.q = '';
    const box = $('#search');
    if (box) box.value = '';
    changed();
  },
  'add-picked': () => {
    const S = store.S, { from, picked } = ui.add;
    if (from === 'active') {
      const a = S.active;
      if (a) {
        const plan = new Set(planFor(S, a.type).map(key));
        picked.forEach(n => a.ex.push(newExercise(S, n, a.date, !plan.has(key(n)))));
        save();
      }
      go('workout');
    } else if (from === 'choose') {
      const c = chooseState();
      picked.forEach(n => { c.extras.push(n); c.off.delete(key(n)); });
      go('workout');
    } else {
      ui.screen = 'settings';
      editPlan(from, list => list.push(...picked));
    }
  },

  progress: el => { ui.progress = el.dataset.v; render(); },
  'chart-lift': el => { ui.lift = el.dataset.v; render(); window.scrollTo(0, 0); },
  'all-lifts': () => { ui.allLifts = true; render(); },

  'travel-on': () => {
    const S = store.S, { from, to } = travelForm(), now = today();
    if (!from || !to) return toast('Choose both dates');
    if (to < from) return toast('Back cannot be before Leaving');
    // replaces a current or planned trip; finished trips stay
    S.trips = S.trips.filter(t => t.to < now && (t.to < from || t.from > to));
    S.trips.push({ from, to });
    save();
    ui.travel = null;
    go('today');
  },
  'end-trip': () => {
    const S = store.S, t = currentTrip(), now = today();
    if (!t) return;
    if (t.from >= now) S.trips.splice(S.trips.indexOf(t), 1);
    else t.to = addDays(now, -1);
    ui.travel = null;
    changed();
  },

  'plan-up': el => { const i = Number(el.dataset.i); editPlan(el.dataset.type, list => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; }); },
  'plan-remove': el => editPlan(el.dataset.type, list => list.splice(Number(el.dataset.i), 1)),
  'plan-reset': () => { if (confirm('Reset the weekly plan to the default?')) { delete store.S.plan; changed(); } },
  download,
  copy,
  'restore-text': () => {
    const text = $('#paste').value.trim();
    if (!text) return toast('Paste a backup first');
    restore(text);
  },
  erase: () => {
    if (!confirm('Erase all data on this device?')) return;
    if (!confirm('Are you sure? This cannot be undone.')) return;
    erase();
    allowSleep();
    render();
    toast('All data erased');
  }
};

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (el.tagName === 'A') ev.preventDefault();
  if (checkDate()) return;
  const action = ACTIONS[el.dataset.act];
  if (action) action(el);
});

/* ---------- typed input ---------- */
const DAY_FIELDS = {
  weight: { min: 30, max: 250, message: 'Weight must be 30 to 250 kg' },
  steps: { min: 0, max: 100000, message: 'Steps must be 0 to 100,000', whole: true },
  bed: { min: 0, max: 24, message: 'Sleep must be 0 to 24 hours' }
};

// returns undefined to remove, null to refuse, else the number
function readNumber(el, min, max) {
  if (el.validity.badInput) return null;
  if (el.value.trim() === '') return undefined;
  const v = Number(el.value);
  return v >= min && v <= max ? v : null;
}
function put(obj, k, v) { if (v === undefined) delete obj[k]; else obj[k] = v; }

function commit(el) {
  const S = store.S;
  if (el.dataset.day) {
    const day = ui.day || today(), k = el.dataset.day, rule = DAY_FIELDS[k];
    const old = S.days[day] && S.days[day][k];
    let v = readNumber(el, rule.min, rule.max);
    if (v === null) { el.value = old == null ? '' : old; return toast(rule.message); }
    if (v !== undefined && rule.whole) v = Math.round(v);
    if (v === old) return;
    put(S.days[day] || (S.days[day] = {}), k, v);
  } else if (el.dataset.goal) {
    const holder = el.dataset.goal === 'season' ? S.goal.seasons : S.goal;
    const k = el.dataset.goal === 'season' ? el.dataset.id : el.dataset.goal;
    const v = readNumber(el, 30, 250);
    if (v === null) { el.value = holder[k] == null ? '' : holder[k]; return toast('Weight must be 30 to 250 kg'); }
    put(holder, k, v);
  } else if ('stepgoal' in el.dataset) {
    const v = readNumber(el, 1, 100000);
    if (v === null) { el.value = S.set.steps; return toast('Step goal must be 1 to 100,000'); }
    S.set.steps = v === undefined ? 8000 : Math.round(v);
  } else if (el.dataset.check) {
    const season = seasonOf(today()).id, when = el.dataset.when, k = el.dataset.check;
    const c = S.checks[season] || (S.checks[season] = {});
    const holder = c[when] || (c[when] = {});
    let v;
    if (k === 'km') {
      v = el.value.trim();
      if (v && !/^\d{1,2}:[0-5]\d$/.test(v)) { el.value = holder[k] || ''; return toast('Use minutes and seconds, like 7:30'); }
      v = v || undefined;
    } else {
      v = readNumber(el, 0, 1000);
      if (v === null) { el.value = holder[k] == null ? '' : holder[k]; return toast('That number is not valid'); }
    }
    put(holder, k, v);
  } else return;
  save();
  render();
}

// set inputs are saved on every keystroke so a reload loses nothing
function storeSet(el) {
  const a = active();
  if (!a || el.validity.badInput) return;
  const s = current().sets[Number(el.dataset.j)];
  if (!s) return;
  const v = el.value === '' ? '' : Math.max(0, Number(el.value));
  s[el.dataset.set] = v;
  if (el.dataset.set === 'r' && !(v > 0)) s.done = false;
  save();
}

document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.dataset.set) storeSet(el);
  else if (el.id === 'search') { ui.add.q = el.value; render(); }
  else if (el.dataset.travel) travelForm()[el.dataset.travel] = el.value;
});

document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.dataset.set) {
    const limit = el.dataset.set === 'w' ? 250 : 200;
    if (Number(el.value) > limit && !confirm(`${el.value} ${el.dataset.set === 'w' ? 'kg' : 'reps'} looks like a typo. Keep it?`)) el.value = '';
    storeSet(el);
    render();
  } else if (el.dataset.travel) {
    travelForm()[el.dataset.travel] = el.value;
    render();
  } else if (el.dataset.pick) { ui.lift = el.value; render(); }
  else if ('restore' in el.dataset) {
    const file = el.files[0];
    if (!file) return;
    file.text().then(text => { el.value = ''; restore(text); });
  } else commit(el);
});

// keep a typed value if the app is closed with the keyboard still open
window.addEventListener('pagehide', () => {
  const el = document.activeElement;
  if (el && el.dataset && el.dataset.day) commit(el);
});

/* ---------- lifecycle ---------- */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (!checkDate()) tick();
  keepAwake();
});
window.addEventListener('pageshow', () => checkDate());
setInterval(() => { checkDate(); tick(); }, 500);

upgradeActive(store.S.active);
render();
keepAwake();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* optional */ }
