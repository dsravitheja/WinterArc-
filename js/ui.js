// What is on screen. Saved data lives in store.js; this is not persisted.
export const ui = {
  tab: 'today',
  screen: null,       // null | 'add' | 'travel' | 'settings'
  day: null,          // null means today
  progress: 'weight', // 'weight' | 'lifts'
  lift: null,
  allLifts: false,
  historyShown: 10,
  choose: { date: null, type: null, off: new Set(), extras: [] },
  add: { from: 'active', q: '', group: 'Legs', picked: [] },
  travel: null
};
