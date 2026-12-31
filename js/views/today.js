import { store } from '../store.js';
import { ui } from '../ui.js';
import { today, addDays, weekday, dayMonth, diffDays } from '../dates.js';
import { seasonOf, weekNumber, isEasy, tripOn, seasonByIndex } from '../seasons.js';
import { TYPES, TYPE_LABEL, typeTitle } from '../exercises.js';
import { nextType, planFor, typicalMinutes, workoutsOn, doneThisWeek, setCount, formatSet } from '../training.js';
import { FOOD, weighIns, avg7, stepRun } from '../stats.js';
import { esc, num, thousands, plural, tickRow, LEFT, RIGHT } from '../dom.js';

function subtitle(day) {
  if (!isEasy(day)) return `${dayMonth(day)}, week ${weekNumber(day)} of ${seasonOf(day).name}`;
  const next = seasonByIndex(seasonOf(day).index + 1);
  return `${dayMonth(day)}, easy week. ${next.name} starts ${dayMonth(next.start)}`;
}

function typeChips(S, day, next) {
  return `<div class="weekchips">${TYPES.map(t => {
    const done = doneThisWeek(S, t, day);
    const cls = done ? 'done' : t === next ? 'next' : '';
    return `<span class="${cls}">${TYPE_LABEL[t]}${done ? ' ✓' : ''}</span>`;
  }).join('')}</div>`;
}

const travelLink = '<a href="#travel" class="link" data-act="travel">Travelling?</a>';
const summary = w => `${Number(w.mins) > 0 && w.mins <= 180 ? `${Number(w.mins)} min, ` : ''}${plural(setCount(w), 'set')}`;

function workoutCard(S, day) {
  const trip = tripOn(S.trips, day), next = nextType(S), a = S.active;
  const done = workoutsOn(S, day), last = done[done.length - 1];
  let title, line, main, chips = '';
  if (a) {
    title = typeTitle(a.type);
    line = `In progress, ${plural(a.ex.length, 'exercise')}`;
    main = '<button type="button" class="btn" data-act="resume">Resume workout</button>';
  } else if (last) {
    title = `${typeTitle(last.type).replace(/ workout$/, '')} done`;
    line = summary(last);
    main = '<button type="button" class="btn ghost big" data-act="change">Do another</button>';
  } else if (trip) {
    title = 'Hotel room workout';
    line = '3 rounds, 20 minutes, no equipment';
    main = '<button type="button" class="btn" data-act="start-hotel">Start workout</button>';
  } else {
    title = typeTitle(next);
    line = `${plural(planFor(S, next).length, 'exercise')}, about ${typicalMinutes(S)} min`;
    main = `<div class="startrow"><button type="button" class="btn" data-act="start-next">Start workout</button><button type="button" class="btn ghost" data-act="change">Change</button></div>`;
  }
  if (!trip) chips = typeChips(S, day, next);
  const foot = trip ? `<div class="spread tripline"><span class="muted">Travelling until ${esc(dayMonth(trip.to))}</span><button type="button" class="linkbtn" data-act="end-trip">End trip</button></div>` : '';
  return `<section class="card stack" data-key="workout">
    <div class="spread end"><div><h2 class="h-xl">${esc(title)}</h2><p class="muted m4">${esc(line)}</p></div>${trip ? '' : travelLink}</div>
    ${chips}${main}${foot}
  </section>`;
}

function savedCard(S, day) {
  const list = workoutsOn(S, day);
  if (!list.length) return '';
  return `<section class="card list" data-key="saved"><h2 class="h-s">Workouts on this day</h2>${list.map(w => `
    <details data-key="w-${esc(w.id)}"><summary><strong>${esc(typeTitle(w.type))}</strong><span class="muted small">${esc(summary(w))}</span></summary>
    ${w.ex.map(e => `<p class="small"><b>${esc(e.n)}</b><br><span class="muted">${esc(e.sets.map(s => formatSet(e.n, s)).join(', '))}</span></p>`).join('')}</details>`).join('')}</section>`;
}

export function todayView() {
  const S = store.S, now = today(), day = ui.day || now, isToday = day === now;
  const d = S.days[day] || {};
  const average = avg7(weighIns(S), day);
  const trip = tripOn(S.trips, day);
  const goal = trip ? Math.min(6000, Number(S.set.steps)) : Number(S.set.steps);
  const run = stepRun(S, now);
  const pct = Math.max(0, Math.min(100, (Number(d.steps) || 0) / goal * 100));
  return `<header data-key="head">
    <div class="headrow"><h1>${weekday(day)}</h1><span class="brand">FitDAD</span>
      <div class="daynav"><button type="button" class="iconbtn" data-act="day" data-v="-1" aria-label="Previous day">${LEFT}</button>
      <button type="button" class="iconbtn" data-act="day" data-v="1" aria-label="Next day" ${isToday ? 'disabled' : ''}>${RIGHT}</button></div></div>
    <p class="sub dateline">${esc(subtitle(day))}</p>
    ${isToday ? '' : '<button type="button" class="btn ghost slim" data-act="back-today">Back to today</button>'}
  </header>
  ${isToday ? workoutCard(S, day) : savedCard(S, day)}
  <section class="card row" data-key="weight-${day}">
    <div class="grow"><h2 class="h-s"><label for="weight">Morning weight</label></h2><p class="muted small">${average == null ? 'No weigh-ins in these 7 days' : `7-day average ${average.toFixed(1)} kg`}</p></div>
    <input id="weight" class="field lg" type="number" inputmode="decimal" step="0.1" data-day="weight" value="${num(d.weight)}"><span class="muted">kg</span>
  </section>
  <section class="card list" data-key="food-${day}">
    <div class="spread base pb6"><h2 class="h-s">Food check</h2><span class="muted small">${FOOD.filter(([k]) => d[k]).length} of 3</span></div>
    ${FOOD.map(([k, label]) => tickRow(`data-act="food" data-k="${k}"`, !!d[k], `<span class="grow">${label}</span>`)).join('')}
  </section>
  <section class="card" data-key="steps-${day}">
    <div class="row"><div class="grow"><label for="steps" class="h-s">Steps</label><p class="muted small">Goal ${thousands(goal)}, logged ${plural(run, 'day')} in a row</p></div>
      <input id="steps" class="field" type="number" inputmode="numeric" step="1" data-day="steps" value="${num(d.steps)}"></div>
    <div class="bar"><i style="width:${pct.toFixed(0)}%"></i></div>
    <div class="row divided"><div class="grow"><label for="sleep" class="h-s">Sleep</label><p class="muted small">Goal 7 hours</p></div>
      <input id="sleep" class="field" type="number" inputmode="decimal" step="0.5" data-day="bed" value="${num(d.bed)}"></div>
  </section>`;
}
