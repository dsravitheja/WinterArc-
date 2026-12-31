import { store } from '../store.js';
import { ui } from '../ui.js';
import { today, addDays, dayMonth } from '../dates.js';
import { HOTEL } from '../exercises.js';
import { esc, thousands } from '../dom.js';

export const currentTrip = () => store.S.trips.find(t => t.to >= today()) || null;

export function travelForm() {
  if (!ui.travel) {
    const t = currentTrip();
    ui.travel = t ? { from: t.from, to: t.to } : { from: today(), to: addDays(today(), 6) };
  }
  return ui.travel;
}

export function travelView() {
  const S = store.S, form = travelForm(), trip = currentTrip(), now = today();
  const goal = Number(S.set.steps);
  const active = trip && trip.from <= now;
  return `<header data-key="head"><h1>Travel mode</h1><p class="sub">Keep going with less. Your streak stays safe.</p></header>
  ${trip ? `<section class="card spread mid" data-key="trip"><span>${active ? `Travelling until ${dayMonth(trip.to)}` : `Trip planned: ${dayMonth(trip.from)} to ${dayMonth(trip.to)}`}</span><button type="button" class="linkbtn" data-act="end-trip">${active ? 'End trip' : 'Cancel trip'}</button></section>` : ''}
  <section class="card stack" data-key="dates">
    <div class="two"><label class="muted small">Leaving<input class="field date" type="date" data-travel="from" value="${esc(form.from)}"></label>
      <label class="muted small">Back<input class="field date" type="date" data-travel="to" min="${esc(form.from)}" value="${esc(form.to)}"></label></div>
    <div class="two divided"><div><div class="figure">2 a week</div><div class="muted small">workouts, down from 4</div></div>
      <div><div class="figure">${thousands(Math.min(6000, goal))}</div><div class="muted small">steps a day, from ${thousands(goal)}</div></div></div>
  </section>
  <section class="card list" data-key="hotel"><div class="pb8"><h2 class="h-m">Hotel room workout</h2><p class="muted">3 rounds, 20 minutes, no equipment</p></div>
    <ul>${HOTEL.map(h => `<li><span class="b6">${h.title || h.n}</span><span class="muted small">${h.show}</span></li>`).join('')}</ul></section>
  <p class="muted" data-key="note">Back in the gym, the first week repeats your last weights instead of adding more.</p>
  <button type="button" class="btn" data-key="on" data-act="travel-on">${trip ? 'Update travel dates' : 'Turn on travel mode'}</button>
  <button type="button" class="btn ghost" data-key="back" data-act="close">Back</button>`;
}
