import { store } from '../store.js';
import { today, addDays, dayMonth, monday, parse, MONTHS } from '../dates.js';
import { seasonOf, seasonByIndex, weekNumber, tripInWeek, SEASON_WEEKS } from '../seasons.js';
import { gymDays, weekTarget, streak, WEEK_TARGET } from '../training.js';
import { weighIns, avg7, weekHabits } from '../stats.js';
import { esc, num, thousands, plural, GEAR } from '../dom.js';

function grid(S, season, now) {
  const current = weekNumber(now);
  return `<div class="weeks">${Array.from({ length: SEASON_WEEKS }, (_, i) => {
    const mon = addDays(season.start, i * 7), n = gymDays(S, mon, addDays(mon, 6)), isNow = current === i + 1;
    return `<div class="week ${isNow ? 'now' : ''}" role="img" aria-label="Week ${i + 1}: ${plural(n, 'gym day')}${isNow ? ', this week' : ''}">${[4, 3, 2, 1].map(c => `<span class="${n >= c ? 'on' : ''}"></span>`).join('')}<small aria-hidden="true">${i + 1}</small></div>`;
  }).join('')}</div>`;
}

function lastWeek(S, now) {
  const mon = addDays(monday(now), -7), sun = addDays(mon, 6);
  const h = weekHabits(S, mon), list = weighIns(S);
  const a = avg7(list, sun), b = avg7(list, addDays(sun, -7));
  const diff = a == null || b == null ? null : Number((b - a).toFixed(1));
  const fig = (v, l) => `<div><div class="figure">${v}</div><div class="muted small">${l}</div></div>`;
  return `<section class="card stack10" data-key="lastweek"><h2 class="h-s">Last week</h2><div class="two">
    ${fig(`${gymDays(S, mon, sun)} of ${weekTarget(S, mon)}`, 'gym days')}
    ${fig(h.food == null ? '–' : `${h.food} of 21`, 'food checks')}
    ${fig(h.steps == null ? '–' : thousands(h.steps), 'steps a day')}
    ${fig(diff == null ? '–' : `${Math.abs(diff).toFixed(1)} kg`, diff != null && diff < 0 ? 'gained, on average' : 'lost, on average')}
  </div></section>`;
}

function road(S, season, now) {
  const rows = [];
  for (let i = season.index - 1; i <= season.index + 3; i++) {
    const s = seasonByIndex(i);
    const days = gymDays(S, s.start, addDays(s.next, -1));
    if (i < season.index && !days) continue;
    const target = Number(S.goal.seasons[s.id]);
    const m = parse(s.start).getMonth();
    const value = i < season.index ? `${plural(days, 'gym day')}${target ? ` · ${target} kg` : ''}` : target ? `${target} kg` : '';
    rows.push(`<div class="roadrow" data-key="${s.id}"><span class="sdot ${s.key} ${i > season.index ? 'future' : ''}"></span><span><strong>${s.label}</strong> <span class="muted small">${MONTHS[m].slice(0, 3)} to ${MONTHS[m + 2].slice(0, 3)}</span></span><span class="b6">${value}</span></div>`);
  }
  const goal = Number(S.goal.target);
  return `<section class="card list" data-key="road"><h2 class="h-s pb6">${goal ? `The road to ${goal}` : 'The road ahead'}</h2>${rows.join('')}</section>`;
}

function baseline(S, season) {
  const c = S.checks[season.id] || {};
  const rows = [['waist', 'Waist (cm)', 'number', 'decimal'], ['pushups', 'Push-ups (max)', 'number', 'numeric'], ['km', '1 km time (mm:ss)', 'text', 'numeric']];
  return `<section class="card list" data-key="baseline-${season.id}"><details><summary><strong>Baseline and retest</strong></summary>
    <div class="checkgrid head"><span></span><span>Start</span><span>End</span></div>
    ${rows.map(([k, label, type, mode]) => `<div class="checkgrid"><span>${label}</span>${['start', 'end'].map(w => {
      const v = c[w] && c[w][k] != null ? c[w][k] : '';
      return `<input class="field" type="${type}" inputmode="${mode}" ${k === 'km' ? 'placeholder="mm:ss"' : 'min="0" step="any"'} aria-label="${label}, ${w}" data-check="${k}" data-when="${w}" value="${type === 'number' ? num(v) : esc(v)}">`;
    }).join('')}</div>`).join('')}
  </details></section>`;
}

export function seasonView() {
  const S = store.S, now = today(), season = seasonOf(now);
  const target = Number(S.goal.seasons[season.id]);
  const total = gymDays(S, season.start, addDays(season.next, -1));
  const run = streak(S, now);
  const trips = Array.from({ length: SEASON_WEEKS }, (_, i) => i + 1).filter(w => w <= weekNumber(now) && tripInWeek(S.trips, addDays(season.start, (w - 1) * 7)));
  return `<header class="spread top" data-key="head"><div><h1>${season.label}</h1><p class="sub">${dayMonth(season.start)} to ${dayMonth(season.end)}${target ? `, aiming for ${target} kg` : ''}</p></div>
    <button type="button" class="iconbtn" aria-label="Settings" data-act="settings">${GEAR}</button></header>
  <section class="card stack10" data-key="gym"><div class="spread base"><h2 class="h-s">Gym days</h2><span class="muted small">${total} so far, ${WEEK_TARGET} a week</span></div>
    ${grid(S, season, now)}
    <p class="b6">Streak: ${plural(run, 'week')}</p>
    <p class="muted small">Weeks 1–2 set your baseline. ${trips.length ? `Week ${trips.join(', ')} included travel, so the target was 2 days. ` : ''}Week 12 is light, with a retest.</p>
  </section>
  ${lastWeek(S, now)}
  ${road(S, season, now)}
  ${baseline(S, season)}`;
}
