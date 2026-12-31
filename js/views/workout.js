import { store } from '../store.js';
import { ui } from '../ui.js';
import { today, dayMon } from '../dates.js';
import { TYPES, TYPE_LABEL, GROUPS, typeLabel, typeTitle, key, canon, repUnit, groupOf } from '../exercises.js';
import { nextType, planFor, history, setCount, formatSet, lastSets, heaviestSet, target, targetLine, catalogue, isFinished, nextPending } from '../training.js';
import { esc, num, plural, tickRow, TICK } from '../dom.js';

// reset the day's choices when the date changes
export function chooseState() {
  const c = ui.choose, now = today();
  if (c.date !== now) Object.assign(c, { date: now, type: null, off: new Set(), extras: [] });
  return c;
}
export function chosen() {
  const S = store.S, c = chooseState();
  const type = c.type || nextType(S);
  const plan = planFor(S, type);
  const inPlan = new Set(plan.map(key));
  const extras = c.extras.filter(n => !inPlan.has(key(n)));
  const all = [...plan, ...extras];
  return { type, all, extras: new Set(extras.map(key)), names: all.filter(n => !c.off.has(key(n))) };
}

function historyCard(S) {
  const list = history(S).reverse();
  const shown = list.slice(0, ui.historyShown);
  return `<section class="card list" data-key="history"><h2 class="h-s pb6">History</h2>
    ${shown.length ? shown.map(w => `<details data-key="h-${esc(w.id)}"><summary><strong>${esc(dayMon(w.date))} · ${esc(typeLabel(w.type))}</strong><span class="muted small">${Number(w.mins) > 0 && w.mins <= 180 ? `${Number(w.mins)} min · ` : ''}${plural(setCount(w), 'set')}</span></summary>
      ${w.ex.map(e => `<p class="small"><b>${esc(e.n)}</b><br><span class="muted">${esc(e.sets.map(s => formatSet(e.n, s)).join(', '))}</span></p>`).join('')}
      <button type="button" class="btn ghost slim" data-act="delete-workout" data-id="${esc(w.id)}">Delete</button></details>`).join('')
    : '<p class="muted small pb10">No workouts yet. Your first session sets your starting weights.</p>'}
    ${list.length > shown.length ? '<button type="button" class="btn ghost" data-act="more-history">Show more</button>' : ''}
  </section>`;
}

function chooseView() {
  const S = store.S, c = chooseState(), pick = chosen(), n = pick.names.length;
  return `<header data-key="head"><h1>Today’s exercises</h1><p class="sub">Untick what you don’t feel like. Add what you do.</p></header>
  <div class="chips" data-key="types">${TYPES.map(t => `<button type="button" class="chip" aria-pressed="${pick.type === t}" data-act="pick-type" data-v="${t}">${TYPE_LABEL[t]}</button>`).join('')}</div>
  <section class="card list ticks" data-key="list-${pick.type}">${pick.all.length ? pick.all.map(name => tickRow(`data-act="toggle-ex" data-n="${esc(name)}" data-key="${esc(key(name))}"`, !c.off.has(key(name)),
    `<span class="grow">${esc(name)}</span>${pick.extras.has(key(name)) ? '<span class="tag">Extra</span>' : ''}`)).join('') : '<p class="muted small">No exercises in this day’s plan.</p>'}</section>
  <button type="button" class="btn ghost" data-key="add" data-act="open-add" data-v="choose">+ Add exercise</button>
  <p class="muted small" data-key="note">Changes are for today only. Your weekly plan stays the same.</p>
  <button type="button" class="btn" data-key="start" data-act="start-chosen" ${n ? '' : 'disabled'}>Start with ${plural(n, 'exercise')}</button>
  ${historyCard(S)}`;
}

/* ---- in progress ---- */
const rangeText = e => (e.lo == null ? 'max' : e.lo === e.hi ? String(e.lo) : `${e.lo}–${e.hi}`);

function targetFor(S, a, e) {
  if (e.hotel) return { line: `Today: ${e.note || (repUnit(e.n) === 'seconds' ? `${e.lo} to ${e.hi} seconds` : `${e.lo} reps`)}.`, w: null };
  const t = target(S, e.n, a.date);
  return { line: targetLine(t, e.n), w: t.w, t };
}

function exerciseCard(S, a, e) {
  const last = lastSets(S, e.n), unit = repUnit(e.n);
  const unitLabel = unit === 'reps' ? 'Reps' : unit === 'seconds' ? 'Seconds' : 'Metres';
  return `<section class="card stack10" data-key="ex-${esc(e.uid)}">
    <div><h2 class="h-l">${esc(e.n)}</h2>
      ${last.length ? `<p class="muted m4">Last time ${esc(last.map(s => formatSet(e.n, s)).join(', '))}</p>` : ''}
      ${e.skipped ? '<p class="tag m4">Skipped</p>' : ''}</div>
    <p class="target">${esc(targetFor(S, a, e).line)}</p>
    <div class="setgrid head"><span>Set</span><span>${e.bw ? '' : 'kg'}</span><span>${unitLabel}</span><span>Done</span></div>
    ${e.sets.map((s, j) => `<div class="setgrid" data-key="set-${j}">
      <span class="muted">${j + 1}</span>
      ${e.bw ? '<span class="bw">BW</span>' : `<input class="field set" type="number" inputmode="decimal" step="0.5" min="0" aria-label="Set ${j + 1} weight in kg" data-set="w" data-j="${j}" value="${num(s.w)}">`}
      <input class="field set" type="number" inputmode="numeric" step="1" min="0" aria-label="Set ${j + 1} ${unit === 'reps' ? 'reps' : unit}" placeholder="${rangeText(e)}" data-set="r" data-j="${j}" value="${num(s.r)}">
      <button type="button" class="donebtn" aria-label="Set ${j + 1} done" aria-pressed="${!!s.done}" data-act="set-done" data-j="${j}">${s.done ? TICK : ''}</button>
    </div>`).join('')}
    <div class="three"><button type="button" class="btn ghost" data-act="add-set">+ Set</button><button type="button" class="btn ghost" data-act="remove-set">− Set</button><button type="button" class="btn ghost" data-act="skip">Skip exercise</button></div>
  </section>`;
}

function upNextText(S, a, e) {
  const parts = [];
  if (e.extra) parts.push('Extra for today');
  const done = e.sets.filter(s => s.done).length;
  if (e.skipped) parts.push('Skipped');
  if (done) parts.push(`${done} of ${plural(e.sets.length, 'set')} done`);
  else if (!e.skipped) {
    const w = e.bw ? null : targetFor(S, a, e).w;
    if (w != null) parts.push(`${w} kg`);
    const unit = repUnit(e.n);
    parts.push(e.lo == null ? `${plural(e.sets.length, 'set')}, as many as you can`
      : `${plural(e.sets.length, 'set')} of ${e.lo === e.hi ? e.lo : `${e.lo} to ${e.hi}`}${unit === 'reps' ? '' : ` ${unit}`}`);
  }
  return parts.join(', ');
}

export const elapsedMinutes = a => Math.max(0, Math.floor((Date.now() - a.t0) / 60000));

function activeView() {
  const S = store.S, a = S.active, e = a.ex[a.cur];
  const next = nextPending(a);
  const others = a.ex.map((x, i) => [x, i]).filter(([, i]) => i !== a.cur);
  const allDone = e && isFinished(e);
  const finishIsNext = next < 0 && (allDone || (e && e.skipped));
  return `<header data-key="head"><h1>${esc(typeTitle(a.type))}</h1><p class="sub">Exercise ${a.cur + 1} of ${a.ex.length}, <span id="elapsed">${elapsedMinutes(a)}</span> min in</p></header>
  ${e ? exerciseCard(S, a, e) : ''}
  ${allDone && next >= 0 ? `<button type="button" class="btn" data-key="next" data-act="next-ex">Next: ${esc(a.ex[next].n)}</button>` : ''}
  <section class="card list" data-key="upnext">
    <div class="spread mid pb4"><h2 class="h-s">Up next</h2><button type="button" class="linkbtn" data-act="open-add" data-v="active">+ Add exercise</button></div>
    ${others.map(([x, i]) => `<div class="upnext" data-key="u-${esc(x.uid)}"><div class="grow"><div class="b6">${esc(x.n)}</div><div class="muted small">${esc(upNextText(S, a, x))}</div></div>
      ${isFinished(x) ? `<button type="button" class="btn ghost mini" aria-label="Edit ${esc(x.n)}" data-act="open-ex" data-i="${i}">Edit</button>`
        : `<button type="button" class="btn ghost mini" aria-label="Do ${esc(x.n)} now" data-act="open-ex" data-i="${i}">Do now</button>`}</div>`).join('')}
  </section>
  <button type="button" class="btn ${finishIsNext ? '' : 'ghost'}" data-key="finish" data-act="finish">Finish workout</button>
  <button type="button" class="btn ghost" data-key="discard" data-act="discard">Discard workout</button>`;
}

export const workoutView = () => (store.S.active ? activeView() : chooseView());

/* ---- add exercise (today, running workout or weekly plan) ---- */
export function takenKeys() {
  const S = store.S, from = ui.add.from;
  if (from === 'active') return new Set((S.active ? S.active.ex : []).map(e => key(e.n)));
  if (from === 'choose') return new Set(chosen().all.map(key));
  return new Set(planFor(S, from).map(key));
}

function lastTime(S, name) {
  const best = heaviestSet(lastSets(S, name));
  if (!best) return 'New';
  const unit = repUnit(name);
  if (!Number(best.w)) return `Last time ${Number(best.r) || 0} ${unit}`;
  return `Last time ${Number(best.w)} kg × ${Number(best.r) || 0}`;
}

export function addView() {
  const S = store.S, st = ui.add, taken = takenKeys();
  const q = st.q.trim().toLowerCase();
  const all = catalogue(S);
  for (const p of st.picked) if (!all.some(n => key(n) === key(p))) all.push(p);
  const matches = all.filter(n => !taken.has(key(n)) && (q ? n.toLowerCase().includes(q) : groupOf(n, S.groups) === st.group));
  const exists = q && (taken.has(key(q)) || all.some(n => n.toLowerCase().includes(q)));
  const count = st.picked.length;
  const where = st.from === 'active' || st.from === 'choose' ? 'today' : TYPE_LABEL[st.from];
  return `<header data-key="head"><h1>Add exercise</h1><p class="sub">Any muscle group, any day</p></header>
  <input data-key="search" id="search" class="search" type="search" aria-label="Search exercises" placeholder="Search or type a new exercise" autocomplete="off" value="${esc(st.q)}">
  <div class="chips three" data-key="groups">${GROUPS.map(g => `<button type="button" class="chip" aria-pressed="${st.group === g}" data-act="group" data-v="${g}">${g}</button>`).join('')}</div>
  ${matches.length ? `<section class="card list ticks" data-key="results">${matches.map(n => tickRow(`data-act="pick-ex" data-n="${esc(n)}" data-key="${esc(key(n))}"`, st.picked.some(p => key(p) === key(n)),
    `<span class="grow pad6">${esc(n)}<span class="muted small block">${esc(lastTime(S, n))}</span></span>`)).join('')}</section>`
    : q ? (exists ? '<p class="muted small" data-key="none">Already in today’s list.</p>'.replace('today’s list', where === 'today' ? 'today’s list' : `the ${where} plan`)
      : `<button type="button" class="btn ghost" data-key="create" data-act="create-ex">Create “${esc(canon(st.q))}”</button>`)
      : '<p class="muted small" data-key="none">Everything in this group is already in the list.</p>'}
  <p class="muted small" data-key="note">Extras count towards their own muscle group in Progress.</p>
  ${count ? `<button type="button" class="btn" data-key="add" data-act="add-picked">Add ${count} to ${where}</button>`
    : `<button type="button" class="btn ghost big" data-key="add" data-act="close">${st.from === 'active' ? 'Back to workout' : 'Back'}</button>`}`;
}
