import { store } from '../store.js';
import { ui } from '../ui.js';
import { today, addDays, diffDays, dayMon, dayMonth, monday, MONTHS, parse, fmt } from '../dates.js';
import { seasonOf, isEasy } from '../seasons.js';
import { GROUPS } from '../exercises.js';
import { liftRecords, setsByGroup } from '../training.js';
import { weighIns, avg7, currentAverage, weeklyLoss, seasonBaseline, whenReached, stall } from '../stats.js';
import { esc, plural } from '../dom.js';

const r1 = x => Number(x.toFixed(1));

// about four evenly spaced round gridline values covering [min, max]
function ticks(min, max) {
  if (max - min < 1) { min -= 1; max += 1; }
  const span = max - min;
  const step = [0.5, 1, 2, 5, 10, 20, 25, 50, 100].find(s => span / s <= 3) || 200;
  const lo = Math.floor(min / step) * step, out = [lo];
  while (out[out.length - 1] < max || out.length < 2) out.push(out[out.length - 1] + step);
  return out;
}
const f = x => x.toFixed(1);
const grid = (values, y, x1, x2) => values.map(v => `<line x1="${x1}" x2="${x2}" y1="${f(y(v))}" y2="${f(y(v))}" class="gridline"/><text x="${x1 - 8}" y="${f(y(v) + 4)}" text-anchor="end" class="axis">${r1(v)}</text>`).join('');

// Put a chart label near its marker without covering any dot or line. `spare` is a free spot.
function placeLabel(text, px, py, obstacles, spare) {
  const w = text.length * 7.6, h = 14;
  for (const gap of [10, 18, 28, 40, 54]) {
    for (const [dx, dy] of [[0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [1, 0], [-1, 0]]) {
      const left = dx > 0 ? px + 6 : dx < 0 ? px - 6 - w : Math.min(316 - w, Math.max(32, px - w / 2));
      const top = dy < 0 ? py - gap - h : dy > 0 ? py + gap : py - h / 2;
      if (left < 32 || left + w > 320 || top < 1 || top + h > 205) continue;
      if (!obstacles.some(o => o.x > left - o.r && o.x < left + w + o.r && o.y > top - o.r && o.y < top + h + o.r)) return { left, top, w, h };
    }
  }
  return spare;
}
const labelText = (text, box) => `<text x="${f(box.left)}" y="${f(box.top + 12)}" class="label">${text}</text>`;
const along = (a, b, r) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
  return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n, r }));
};

function weightChart(list, season, day, target, avg) {
  const last = isEasy(day) ? addDays(season.next, -1) : season.end;
  const pts = list.filter(p => p.k >= season.start && p.k <= last && p.k <= day);
  if (!pts.length) return '<p class="muted small">No weigh-ins yet this season.</p>';
  const line = pts.map(p => ({ k: p.k, v: avg7(list, p.k) }));
  const values = [...pts.map(p => p.w), ...line.map(p => p.v)];
  if (target) values.push(target);
  const t = ticks(Math.min(...values), Math.max(...values));
  const span = diffDays(season.start, last);
  const x = k => 30 + diffDays(season.start, k) / span * 286;
  // the strip above the plot (y < 26) is always free for a label
  const y = v => 26 + (t[t.length - 1] - v) / (t[t.length - 1] - t[0]) * 148;
  const end = line[line.length - 1];
  const months = [];
  for (let i = 1; i <= 3; i++) {
    const s = parse(season.start), k = fmt(new Date(s.getFullYear(), s.getMonth() + i, 1));
    if (x(k) > 80 && x(k) < 262) months.push(k);
  }
  const targetY = target ? y(target) : 0, targetX = target ? x(season.end) : 0;
  const nowAt = { x: x(end.k), y: y(end.v) };
  const dashed = target && !isEasy(day);
  const path = line.map(p => ({ x: x(p.k), y: y(p.v) }));
  const obstacles = [
    ...pts.map(p => ({ x: x(p.k), y: y(p.w), r: 3 })),
    ...path.flatMap((q, i) => (i ? along(path[i - 1], q, 2) : [{ ...q, r: 2 }])),
    ...(dashed ? along(nowAt, { x: targetX, y: targetY }, 2) : []),
    { ...nowAt, r: 7 },
    ...(target ? [{ x: targetX, y: targetY, r: 6 }] : [])
  ];
  const nowText = `${f(end.v)} now`, targetText = target ? `${r1(target)} target` : '';
  const nowBox = placeLabel(nowText, nowAt.x, nowAt.y, obstacles, { left: Math.min(316 - nowText.length * 7.6, Math.max(32, nowAt.x - 30)), top: 2, w: nowText.length * 7.6, h: 14 });
  for (let dx = 0; dx <= nowBox.w; dx += 6) for (const dy of [2, 7, 12]) obstacles.push({ x: nowBox.left + dx, y: nowBox.top + dy, r: 4 });
  const targetBox = target && placeLabel(targetText, targetX, targetY, obstacles, { left: 320 - targetText.length * 7.6, top: 189, w: targetText.length * 7.6, h: 14 });
  return `<svg viewBox="0 0 322 230" class="chart" role="img" aria-label="Weight from ${dayMonth(season.start)} to ${dayMonth(last)}, 7-day average ${f(avg)} kg${target ? `, target ${r1(target)} kg` : ''}">
    ${grid(t, y, 30, 316)}
    <text x="30" y="224" class="axis">${dayMon(season.start)}</text>${months.map(k => `<text x="${f(x(k))}" y="224" text-anchor="middle" class="axis">${dayMon(k)}</text>`).join('')}<text x="316" y="224" text-anchor="end" class="axis">${dayMon(last)}</text>
    ${pts.map(p => `<circle cx="${f(x(p.k))}" cy="${f(y(p.w))}" r="2.5" class="weighdot"/>`).join('')}
    <polyline points="${line.map(p => `${f(x(p.k))},${f(y(p.v))}`).join(' ')}" class="trend"/>
    ${dashed ? `<line x1="${f(nowAt.x)}" y1="${f(nowAt.y)}" x2="${f(targetX)}" y2="${f(targetY)}" class="dash"/>` : ''}
    ${target ? `<circle cx="${f(targetX)}" cy="${f(targetY)}" r="5" class="targetdot"/>` : ''}
    <circle cx="${f(nowAt.x)}" cy="${f(nowAt.y)}" r="5.5" class="nowdot"/>
    ${labelText(nowText, nowBox)}
    ${target ? labelText(targetText, targetBox) : ''}
  </svg>`;
}

const figure = (value, label) => `<div><div class="figure">${value}</div><div class="muted small">${label}</div></div>`;
const SUGGEST = {
  protein: 'Have protein at every meal. Tick “Protein at every meal” each day.',
  portions: 'Keep portions sensible. Tick “Sensible portions” each day.',
  nosnacks: 'Cut snacks and sugary drinks. Tick “No snacks or sugary drinks” each day.',
  steps: 'Add steps. Try 2,000 more steps a day.'
};

function weightPanel() {
  const S = store.S, day = today(), season = seasonOf(day), list = weighIns(S);
  const goal = Number(S.goal.target) || null;
  const seasonTarget = Number(S.goal.seasons[season.id]) || null;
  const setGoal = '<button type="button" class="btn" data-key="setgoal" data-act="settings">Set your goal</button>';
  const now = currentAverage(list, day);
  if (!now) {
    return `<section class="card" data-key="empty"><p>No weigh-ins yet. Add your morning weight on the Today tab.</p></section>${goal ? '' : setGoal}`;
  }
  const base = seasonBaseline(list, season);
  const rate = weeklyLoss(list, day);
  const lost = base == null ? null : r1(base - now.avg);
  const start = Number(S.goal.start) || base;
  const reached = goal && now.avg <= goal + 1e-9;
  let sentence = '';
  if (goal) {
    if (reached) sentence = 'Goal reached';
    else if (rate != null && rate >= 0.1 - 1e-9) {
      const w = whenReached(now.avg, goal, rate, day);
      sentence = `At this pace you reach ${r1(goal)} kg in <strong>${w.part} ${MONTHS[w.month]}${w.year === parse(day).getFullYear() ? '' : ` ${w.year}`}</strong>.`;
    } else sentence = `Keep weighing in. A date for ${r1(goal)} kg appears once your weight is trending down.`;
  }
  const done = start && goal ? (reached ? 1 : Math.max(0, Math.min(1, start > goal ? (start - now.avg) / (start - goal) : 0))) : 0;
  const change = stall(S, list, day, goal);
  return `<section class="card stack10" data-key="average">
    <div><div class="hero">${f(now.avg)} <span>kg</span></div><p class="muted m6">${now.ago == null ? '7-day average. Dots are single weigh-ins.' : `7-day average. Last weighed ${plural(now.ago, 'day')} ago`}</p></div>
    ${weightChart(list, season, day, seasonTarget, now.avg)}
  </section>
  <section class="card figures" data-key="figures">
    ${figure(lost == null ? '–' : `${f(Math.abs(lost))} kg`, lost != null && lost < 0 ? 'gained this season' : 'lost this season')}
    ${figure(rate == null ? '–' : `${Math.abs(rate).toFixed(2)} kg`, rate != null && rate < -0.005 ? 'gained per week' : 'lost per week')}
    ${goal ? figure(`${f(Math.max(0, now.avg - goal))} kg`, `left to ${r1(goal)}`) : ''}
  </section>
  ${goal ? `<section class="card" data-key="goal">
    <div class="spread"><span>${start ? r1(start) : ''}</span><span class="b6">${r1(goal)} kg</span></div>
    <div class="bar goal"><i style="width:${(done * 100).toFixed(0)}%"></i></div>
    <p>${sentence}</p></section>` : setGoal}
  ${change ? `<section class="card stack10" data-key="stall"><h2 class="h-s">Your average is flat. One change to try</h2><p>${SUGGEST[change]}</p></section>`
    : '<p class="muted" data-key="hint">If the average stays flat for 3 weeks, FitDAD suggests one change to try.</p>'}`;
}

function liftChart(rec) {
  const pts = rec.points, values = pts.map(p => p.v);
  const t = ticks(Math.min(...values), Math.max(...values));
  const first = pts[0].date, span = diffDays(first, pts[pts.length - 1].date);
  const x = (p, i) => (pts.length === 1 ? 173 : 34 + (span ? diffDays(first, p.date) / span : i / (pts.length - 1)) * 268);
  const y = v => 32.7 + (t[t.length - 1] - v) / (t[t.length - 1] - t[0]) * 90;
  const xy = pts.map((p, i) => `${f(x(p, i))},${f(y(p.v))}`);
  return `<svg viewBox="0 0 322 150" class="chart" role="img" aria-label="${esc(rec.n)}, ${pts.length === 1 ? `${values[0]} ${rec.unit} on ${dayMonth(first)}` : `from ${values[0]} ${rec.unit} on ${dayMonth(first)} to ${values[values.length - 1]} ${rec.unit} on ${dayMonth(pts[pts.length - 1].date)}`}">
    ${grid(t, y, 34, 312)}
    <polyline points="${xy.join(' ')}" class="trend"/>
    ${pts.map((p, i) => `<circle cx="${f(x(p, i))}" cy="${f(y(p.v))}" r="4.5" class="liftdot"/>`).join('')}
    ${pts.length === 1 ? `<text x="173" y="146" text-anchor="middle" class="axis">${dayMon(first)}</text>`
      : `<text x="34" y="146" class="axis">${dayMon(first)}</text><text x="302" y="146" text-anchor="end" class="axis">${dayMon(pts[pts.length - 1].date)}</text>`}
  </svg>`;
}

function liftsPanel() {
  const S = store.S, records = liftRecords(S);
  const lastMon = addDays(monday(today()), -7);
  const groups = setsByGroup(S, lastMon, addDays(lastMon, 6), GROUPS);
  const max = Math.max(...groups.map(g => g[1]));
  const bars = `<section class="card bars" data-key="bars"><h2 class="h-s">Sets last week</h2>
    ${max ? groups.map(([g, n]) => `<div class="barrow"><span>${g}</span><div><div class="hbar" style="width:${(n / max * 100).toFixed(0)}%"></div></div><span class="n">${n}</span></div>`).join('') : '<p class="muted small">No sets logged last week.</p>'}
  </section>`;
  if (!records.length) return `<section class="card" data-key="empty"><p>No lifts yet. Finish a workout to see your progress.</p></section>${bars}`;
  const rec = records.find(r => r.key === ui.lift) || records[0];
  const grown = records.filter(r => r.points.length >= 2);
  const shown = ui.allLifts ? grown : grown.slice(0, 6);
  return `<section class="card stack8" data-key="lift">
    <div class="pickwrap"><select class="picker" aria-label="Exercise" data-pick="lift">${records.map(r => `<option value="${esc(r.key)}" ${r === rec ? 'selected' : ''}>${esc(r.n)}</option>`).join('')}</select></div>
    <div class="spread"><p class="muted small">${rec.byReps ? `Most ${rec.unit} each session` : 'Heaviest set each session'}</p><div class="right"><div class="best">${rec.best} ${rec.unit}</div><div class="small accent">Personal best</div></div></div>
    ${liftChart(rec)}
  </section>
  ${grown.length ? `<section class="card list" data-key="firstbest"><h2 class="h-s pb6">First session to best</h2>
    ${shown.map(r => `<button type="button" class="liftrow" data-act="chart-lift" data-v="${esc(r.key)}" data-key="${esc(r.key)}"><span class="grow">${esc(r.n)}</span><span class="muted">${r.points[0].v} to</span><span class="val">${r.best} ${r.unit}</span></button>`).join('')}
    ${grown.length > shown.length ? '<button type="button" class="btn ghost" data-act="all-lifts">Show all</button>' : ''}
  </section>` : ''}
  ${bars}`;
}

export function progressView() {
  const tab = (v, label) => `<button type="button" aria-pressed="${ui.progress === v}" data-act="progress" data-v="${v}">${label}</button>`;
  return `<h1 data-key="head">Progress</h1>
  <div class="switch" data-key="switch">${tab('weight', 'Weight')}${tab('lifts', 'Lifts')}</div>
  ${ui.progress === 'weight' ? weightPanel() : liftsPanel()}`;
}
