// Exercise names, the default plan, muscle groups and per-exercise facts.
export const TYPES = ['push', 'lower', 'pull', 'full'];
export const TYPE_LABEL = { push: 'Push', lower: 'Lower', pull: 'Pull', full: 'Full', travel: 'Hotel room' };
export const typeLabel = t => (Object.hasOwn(TYPE_LABEL, t) ? TYPE_LABEL[t] : `Workout ${t}`);
export const typeTitle = t => (t === 'travel' ? 'Hotel room workout' : TYPES.includes(t) ? `${TYPE_LABEL[t]} day` : typeLabel(t));
export const GROUPS = ['Legs', 'Chest', 'Back', 'Shoulders', 'Arms', 'Core'];

// name, sets, low reps, high reps, step (kg), group
const PLAN_ROWS = {
  push: [['Dumbbell Bench Press', 3, 8, 15, 2.5, 'Chest'], ['Incline Dumbbell Press', 3, 8, 15, 2.5, 'Chest'], ['Shoulder Press (DB or machine)', 3, 8, 15, 2.5, 'Shoulders'], ['Side Lateral Raise', 3, 10, 15, 2.5, 'Shoulders'], ['Tricep Pushdown (cable)', 3, 8, 12, 2.5, 'Arms'], ['Chest Press Machine', 3, 8, 12, 2.5, 'Chest']],
  lower: [['Goblet Squat', 3, 8, 15, 2.5, 'Legs'], ['Leg Press', 3, 8, 12, 5, 'Legs'], ['Romanian Deadlift', 3, 8, 12, 2.5, 'Legs'], ['Leg Curl Machine', 3, 8, 12, 2.5, 'Legs'], ['Leg Extension', 3, 8, 12, 2.5, 'Legs'], ['Calf Raises', 3, 12, 15, 2.5, 'Legs']],
  pull: [['Lat Pulldown', 3, 8, 12, 2.5, 'Back'], ['Seated Cable Row', 3, 8, 12, 2.5, 'Back'], ['Dumbbell Row', 3, 8, 15, 2.5, 'Back'], ['Rear Delt Fly (DB or cable)', 3, 10, 15, 2.5, 'Shoulders'], ['Bicep Curl', 3, 8, 15, 2.5, 'Arms'], ['Hammer Curl', 3, 8, 15, 2.5, 'Arms'], ['Face Pull', 3, 12, 15, 2.5, 'Shoulders']],
  full: [['Deadlift (barbell or DB)', 3, 8, 12, 2.5, 'Legs'], ['Hip Thrust / Glute Bridge', 3, 10, 15, 2.5, 'Legs'], ["Farmer's Carry (metres)", 3, 20, 30, 2.5, 'Core'], ['Pallof Press', 3, 8, 12, 2.5, 'Core'], ['Plank (seconds)', 3, 30, 60, 0, 'Core'], ['Push-up', 3, 8, 15, 0, 'Chest']]
};
export const DEFAULT_PLAN = Object.fromEntries(TYPES.map(t => [t, PLAN_ROWS[t].map(r => r[0])]));

const OTHER_BUILT_IN = [['Incline Dumbbell Crunch Press', 'Chest'], ['Chest Fly Machine', 'Chest'], ['Chest Supported Row', 'Back'], ['Pull-up', 'Back'], ['Rear Delt Fly Machine', 'Shoulders'], ['Tricep Extension (dumbbell)', 'Arms'], ['Walking Lunge', 'Legs'], ['Bodyweight Squat', 'Legs'], ['Split Squat', 'Legs'], ['Backpack Row', 'Back'], ['Sit-up', 'Core'], ['Suitcase Carry (metres)', 'Core']];

export const HOTEL = [
  { n: 'Bodyweight Squat', lo: 15, hi: 15, show: '15 reps' },
  { n: 'Push-up', lo: null, hi: null, show: 'as many as you can, stop 2 short', note: 'As many as you can, stop 2 short' },
  { n: 'Split Squat', lo: 10, hi: 10, show: '10 reps each leg', note: '10 reps each leg' },
  { n: 'Backpack Row', lo: 12, hi: 12, show: '12 reps' },
  { n: 'Plank (seconds)', title: 'Plank', lo: 30, hi: 40, show: '30 to 40 seconds' }
];
export const HOTEL_ROUNDS = 3;

const BUILT_IN = new Map();
TYPES.forEach(t => PLAN_ROWS[t].forEach(([n, sets, lo, hi, step, group]) => BUILT_IN.set(n.toLowerCase(), { n, sets, lo, hi, step, group })));
OTHER_BUILT_IN.forEach(([n, group]) => BUILT_IN.set(n.toLowerCase(), { n, group }));
export const builtInNames = () => [...BUILT_IN.values()].map(x => x.n);

const ALIASES = new Map(Object.entries({
  'palloff': 'Pallof Press', 'pallof': 'Pallof Press', 'palloff press': 'Pallof Press', 'pallof press': 'Pallof Press',
  'dumbell curl': 'Bicep Curl', 'bicep curl': 'Bicep Curl',
  'triceps dumbell': 'Tricep Extension (dumbbell)', 'tricep extension dumbell': 'Tricep Extension (dumbbell)', 'tricep extension (dumbbell)': 'Tricep Extension (dumbbell)',
  'rear dept fly machine': 'Rear Delt Fly Machine', 'rear delt fly machine': 'Rear Delt Fly Machine',
  'leg extension': 'Leg Extension', 'chest supported row': 'Chest Supported Row',
  'squat (barbell or goblet)': 'Goblet Squat', 'goblet squat': 'Goblet Squat',
  'dumbbell shoulder press': 'Shoulder Press (DB or machine)', 'shoulder press (db or machine)': 'Shoulder Press (DB or machine)',
  'dumbell chest push': 'Incline Dumbbell Crunch Press', 'incline dumbbell crunch press': 'Incline Dumbbell Crunch Press'
}));
export const canon = name => {
  const t = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
  return ALIASES.get(t.toLowerCase()) || t;
};
export const key = name => canon(name).toLowerCase();

export const isBodyweight = name => /(push-?up|plank|sit-?up|burpee|mountain climber|dead bug|bird dog|bodyweight)/i.test(name);
export const repUnit = name => (/plank|\(seconds\)/i.test(name) ? 'seconds' : /carry|\(metres\)/i.test(name) ? 'metres' : 'reps');

export function specFor(name) {
  const b = BUILT_IN.get(key(name));
  if (b && b.sets) return { sets: b.sets, lo: b.lo, hi: b.hi, step: b.step };
  const wide = /dumbbell|curl|raise|fly|crunch press/i.test(name);
  return { sets: 3, lo: 8, hi: wide ? 15 : 12, step: 2.5 };
}

const GUESS = [
  ['Legs', /leg (press|curl|extension)|squat|lunge|calf|calves|deadlift|hip|glute|hamstring|quad|step[- ]?up/i],
  ['Shoulders', /shoulder|lateral|rear del[pt]|delt|face pull|overhead press|shrug/i],
  ['Arms', /curl|tricep|bicep|pushdown|forearm|skull/i],
  ['Chest', /chest(?! supported)|bench|push-?up|fly|pec|crunch press|dips?\b/i],
  ['Back', /row|pull|lat\b|back/i],
  ['Core', /plank|pallof|crunch|sit-?up|carry|\bab|core|twist|raise/i],
  ['Chest', /press/i]
];
export function groupOf(name, custom = {}) {
  const k = key(name);
  const own = Object.keys(custom).find(n => key(n) === k);
  if (own && GROUPS.includes(custom[own])) return custom[own];
  const b = BUILT_IN.get(k);
  if (b) return b.group;
  const g = GUESS.find(([, re]) => re.test(name));
  return g ? g[0] : 'Core';
}
