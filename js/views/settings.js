import { store } from '../store.js';
import { today } from '../dates.js';
import { seasonOf, seasonByIndex } from '../seasons.js';
import { TYPES, TYPE_LABEL, key } from '../exercises.js';
import { planFor } from '../training.js';
import { esc, num, icon } from '../dom.js';

const UP = icon('<path d="M12 19V5M6 11l6-6 6 6"/>');
const CROSS = icon('<path d="M6 6l12 12M18 6L6 18"/>');

const goalRow = (label, id, attrs, value) => `<div class="setrow" data-key="${id}"><label for="${id}">${label}</label><input id="${id}" class="field" type="number" inputmode="decimal" step="0.1" ${attrs} value="${num(value)}"></div>`;

export function settingsView() {
  const S = store.S, season = seasonOf(today());
  return `<header data-key="head"><h1>Settings</h1></header>
  <button type="button" class="btn ghost" data-key="back" data-act="close">Back</button>
  <section class="card list" data-key="goal"><h2 class="h-s pb6">Goal</h2>
    ${goalRow('Goal weight (kg)', 'goal-target', 'data-goal="target"', S.goal.target)}
    ${goalRow('Starting weight (kg)', 'goal-start', 'data-goal="start"', S.goal.start)}
    ${[0, 1, 2, 3].map(i => seasonByIndex(season.index + i)).map(s => goalRow(`${s.label} target (kg)`, `goal-${s.id}`, `data-goal="season" data-id="${s.id}"`, S.goal.seasons[s.id])).join('')}
  </section>
  <section class="card list" data-key="steps"><div class="setrow"><label for="step-goal">Daily step goal</label><input id="step-goal" class="field" type="number" inputmode="numeric" step="500" data-stepgoal value="${num(S.set.steps)}"></div></section>
  <section class="card list" data-key="plan"><h2 class="h-s pb6">Weekly plan</h2>
    ${TYPES.map(t => {
      const list = planFor(S, t);
      return `<details data-key="plan-${t}"><summary><strong>${TYPE_LABEL[t]} day</strong><span class="muted small">${list.length} exercises</span></summary>
        ${list.map((n, i) => `<div class="planrow" data-key="${esc(key(n))}"><span class="grow">${esc(n)}</span>
          <button type="button" class="iconbtn" aria-label="Move ${esc(n)} up" data-act="plan-up" data-type="${t}" data-i="${i}" ${i ? '' : 'disabled'}>${UP}</button>
          <button type="button" class="iconbtn" aria-label="Remove ${esc(n)}" data-act="plan-remove" data-type="${t}" data-i="${i}">${CROSS}</button></div>`).join('')}
        <button type="button" class="btn ghost" data-act="open-add" data-v="${t}">+ Add to ${TYPE_LABEL[t]} day</button></details>`;
    }).join('')}
    <button type="button" class="btn ghost" data-act="plan-reset">Reset to default plan</button>
  </section>
  <section class="card stack10" data-key="backup"><h2 class="h-s">Backup</h2>
    <p class="muted small">Your data stays on this device only. Keep a backup somewhere safe.</p>
    <button type="button" class="btn ghost" data-act="download">Download backup file</button>
    <button type="button" class="btn ghost" data-act="copy">Copy to clipboard</button>
    <label class="btn ghost filebtn">Restore from a file<input type="file" accept=".json,application/json" data-restore></label>
    <label class="muted small">Restore from pasted text<textarea id="paste" class="field paste" placeholder="Paste backup here"></textarea></label>
    <button type="button" class="btn ghost" data-act="restore-text">Restore pasted backup</button>
  </section>
  <button type="button" class="btn ghost" data-key="erase" data-act="erase">Erase all data</button>`;
}
