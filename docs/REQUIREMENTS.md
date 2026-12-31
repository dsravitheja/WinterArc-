# FitDAD requirements

FitDAD replaces Winter Arc. It is a phone-first, offline web app for one person: a year-round gym log and weight tracker that runs in seasons. No accounts, no server, no build step. All data stays in the browser's `localStorage`.

Weights and names in this file are examples, never defaults. No personal goal or body weight may be written into the code.

## 1. Must not break

- Storage key stays `winterarc.v1`. Existing users open the new version and find all their history.
- Shape: `{days:{"YYYY-MM-DD":{weight,steps,bed,protein,...}}, workouts:[{id,date,type,mins,ex:[{n,sets:[{w,r}]}]}], weekly, base, set, active}`. New fields are added, never renamed. Unknown fields are kept. `weekly`, `base` and `read` are no longer shown but stay stored.
- Dates are local calendar dates, never UTC. Weeks start on Monday.
- Everything the old app could do in a workout still works (section 5).
- Imported text (exercise names) is escaped wherever it is shown.
- The page works from a subfolder such as `/WinterArc-/`, so all paths are relative.

### One-time clean-up
Runs on load and after restoring a backup, once per data set (`S.v = 3`). Before changing anything, the untouched original is saved under `winterarc.v1.before-fitdad` (never overwritten if it exists).
- Exercise names are normalised (case-insensitive): Palloff / Pallof / Palloff Press → Pallof Press; Dumbell curl → Bicep Curl; Triceps dumbell, Tricep extension dumbell → Tricep Extension (dumbbell); Rear dept fly machine → Rear Delt Fly Machine; Leg extension → Leg Extension; Chest supported row → Chest Supported Row; Squat (barbell or goblet) → Goblet Squat; Dumbbell Shoulder Press → Shoulder Press (DB or machine); **Dumbell chest push and Incline dumbbell crunch press → Incline Dumbbell Crunch Press**, which is separate from Dumbbell Bench Press.
- Any set above 250 kg takes the weight of the previous set of that exercise in that workout (or the next one if it is first).
- Bodyweight exercises (push-up, plank, sit-up) store weight 0.
- Rear Delt Fly (DB or cable) with 20 kg or more on every set becomes Rear Delt Fly Machine. Data already at `S.v = 2` gets only this step.

## 2. Seasons

A season starts on the first Monday of January, April, July or October and lasts 12 weeks (Mon–Sun). The one or two weeks until the next season are **easy weeks** and belong to the season just finished.

| Starts in | Name | id | Theme |
|---|---|---|---|
| Jan | Spring ’27 | `2027-spring` | plum and coral |
| Apr | Summer ’27 | `2027-summer` | white and mango (light) |
| Jul | Monsoon ’27 | `2027-monsoon` | dark green and lime |
| Oct | Winter Arc ’26 | `2026-winter` | navy and mint |

Checks: Spring ’27 is 4 Jan–28 Mar 2027, then an easy week. Summer ’27 starts 5 Apr, Monsoon ’27 5 Jul, Winter Arc ’27 4 Oct. Before 4 Jan 2027 the app is in Winter Arc ’26. 17 Feb 2027 is week 7 of Spring. 31 Dec 2026 is an easy week.

- Colours switch by themselves with the current date; `<html data-season="spring|summer|monsoon|winter">` and the `theme-color` meta follow.
- Weeks 1–2 are the baseline: suggested weights repeat last time. Weeks 3–11 build. Week 12 is light: 2 sets each, no increase, and retest. Easy weeks: 2 sets, no increase.

### Weekly gym target
4 gym days. It is 2 in an easy week or any week that overlaps a trip. A gym day is a date with at least one saved workout, whatever its type. **Streak**: consecutive weeks with at least 3 gym days (2 where the target is 2). The current week adds to the streak once it qualifies, and does not break it before it ends.

## 3. Layout

Four tabs at the bottom: **Today, Workout, Progress, Season**. Settings opens from a gear button (accessible name "Settings") on Season. Widest content 480 px, centred. Usable at 360 px width without sideways scrolling. Respect iPhone safe areas. Touch targets at least 44 px; inputs at least 16 px text. Real `<button>`, `<a>`, `<input>` with labels; toggles use `aria-pressed`; text contrast 4.5:1. Re-rendering never loses scroll position, typed text or focus.

Font: Barlow 400/500/600/700, self-hosted in `fonts/`, falling back to system-ui. Match the mockup's sizes, spacing, radii and colour use.

## 4. Today

- Heading is the weekday, with "FitDAD" opposite. Below: `17 February, week 7 of Spring`, or `31 December, easy week. Spring starts 4 January`. **Previous day** and **Next day** buttons allow filling in another day (not beyond today); a "Back to today" button shows when on another day.
- Workout card (today only): title of the next day type ("Pull day"), "7 exercises, about 40 min" (average of the last 5 workouts of 15–180 min, else 40), four chips Push, Lower, Pull, Full with ✓ when done this week, **Start workout**, **Change** (opens the Workout tab to choose exercises), and a **Travelling?** link.
  - Next type follows the last push/lower/pull/full workout in the order Push → Lower → Pull → Full. Other types are ignored. With no history, start with Push.
  - Workout in progress: the button reads **Resume workout**. Already trained today: "Push day done", minutes and sets, and a **Do another** button.
  - On another day, show the workouts saved on that date, if any, instead.
- **Morning weight**: number input in kg, 0.1 steps, with "7-day average 70.4 kg".
- **Food check**: "Protein at every meal", "Sensible portions", "No snacks or sugary drinks", with "2 of 3". Stored as `protein`, `portions`, `nosnacks`.
- **Steps**: input, progress bar, "Goal 8,000, logged 6 days in a row" (consecutive days with steps, ending today or yesterday). Goal is `set.steps`, or 6,000 on a trip day (never above `set.steps`).
- **Sleep**: hours input, 0.5 steps, "Goal 7 hours". Stored as `bed`.
- Clearing an input removes the value. Everything saves at once. Refuse weight outside 30–250, steps outside 0–100,000 and sleep outside 0–24 with a short message, keeping the previous value.

## 5. Workout

### Choosing (no workout in progress)
Title "Today’s exercises". Chips Push, Lower, Pull, Full (next type preselected). The day's exercises as tick rows, all ticked; untick to leave out. **+ Add exercise** opens Add exercise; additions are ticked and tagged "Extra". Button "Start with 7 exercises" (disabled at 0). Note: "Changes are for today only. Your weekly plan stays the same." Below: **History**, newest first, 10 then "Show more", each expandable to its sets, with **Delete** (confirmed).

### In progress
One exercise is open at a time; the page is titled "Pull day", "Exercise 1 of 7, 6 min in".
- Exercise card: name, "Last time 35×12, 40×10, 35×12", a "Today:" target line, then a row per set with kg, reps and a done button (accessible names "Set 1 weight in kg", "Set 1 reps", "Set 1 done"). Weight is prefilled; reps are empty with the rep range as placeholder. Bodyweight exercises show "BW" instead of a kg input. Timed ones label the column "Seconds", carries "Metres".
- Ticking a set without reps does not tick it: focus the reps field and show "Enter reps first". Ticking starts a 90-second rest bar above the tabs with **+30 s** and **Skip**; at zero it beeps and vibrates if possible.
- **+ Set** copies the last set's weight. **− Set** removes the last set, never below one, and asks first if that set is done. **Skip exercise** moves on and marks it "Skipped".
- When every set is done, a main button offers "Next: Seated cable row", or "Finish workout" after the last one.
- **Up next** lists the other exercises (target, "Extra for today" where it applies, sets done, or "Skipped"), each with **Do now**, and **+ Add exercise**. Finished exercises are listed too and can be reopened with **Edit**.
- **Finish workout** and **Discard workout** are always at the bottom. Finish saves only done sets with reps above 0 and drops empty exercises; with none, it says to mark a set first and stays. Discard asks first.
- Open longer than 3 hours: Finish asks how many minutes it really took (1–180).
- The workout is saved under the date it started, survives a reload at any point, and keeps the screen awake where supported.
- A weight above 250 or reps above 200 asks whether it is a typo.

### Add exercise
Search box ("Search or type a new exercise"), muscle chips Legs, Chest, Back, Shoulders, Arms, Core, and tick rows with "Last time 50 kg × 8" (heaviest set of the last session) or "New". Includes every exercise in the plan, the built-in list and past workouts. Typing filters across all groups; text that matches nothing offers **Create “…”** in the selected group (remembered in `S.groups`). Button "Add 1 to today". Exercises already in today's list are not offered.

### Plan and progression
Default plan, sets × rep range, step in kg:

- **Push**: Dumbbell Bench Press 3×8–15 +2.5; Incline Dumbbell Press 3×8–15 +2.5; Shoulder Press (DB or machine) 3×8–15 +2.5; Side Lateral Raise 3×10–15 +2.5; Tricep Pushdown (cable) 3×8–12 +2.5; Chest Press Machine 3×8–12 +2.5
- **Lower**: Goblet Squat 3×8–15 +2.5; Leg Press 3×8–12 +5; Romanian Deadlift 3×8–12 +2.5; Leg Curl Machine 3×8–12 +2.5; Leg Extension 3×8–12 +2.5; Calf Raises 3×12–15 +2.5
- **Pull**: Lat Pulldown 3×8–12 +2.5; Seated Cable Row 3×8–12 +2.5; Dumbbell Row 3×8–15 +2.5; Rear Delt Fly (DB or cable) 3×10–15 +2.5; Bicep Curl 3×8–15 +2.5; Hammer Curl 3×8–15 +2.5; Face Pull 3×12–15 +2.5
- **Full**: Deadlift (barbell or DB) 3×8–12 +2.5; Hip Thrust / Glute Bridge 3×10–15 +2.5; Farmer's Carry (metres) 3×20–30 +2.5; Pallof Press 3×8–12 +2.5; Plank (seconds) 3×30–60; Push-up 3×8–15

Anything else: 3 sets, 8–12, or 8–15 if the name contains dumbbell, curl, raise, fly or crunch press; +2.5.

Target for next time:
1. Working weight = the heaviest weight in the last session done for at least the bottom of the range; if none, the heaviest weight used.
2. If at least the planned number of sets were done at that weight and every set at that weight reached the top of the range, suggest working weight + step.
3. Otherwise repeat it: "Today: 40 kg for all 3 sets, 8 to 12 reps. Reach 12 on every set and next time goes to 42.5."
4. After an increase the line says so: "Up to 42.5 kg today. Aim for at least 8 reps."
5. No increase in weeks 1–2, week 12, easy weeks, on a trip, or within 7 days after one ends. The line then says "Repeat 40 kg".
6. No history: weight empty, "Start light and find a weight you can lift for 8 to 12 reps".

## 6. Travel mode

Leaving and Back dates (Back not before Leaving), "2 a week, down from 4", steps goal, and the **Hotel room workout** (3 rounds): Bodyweight Squat 15; Push-up, as many as you can, stop 2 short; Split Squat 10 each leg; Backpack Row 12; Plank 30 to 40 seconds. Button **Turn on travel mode**. Trips are stored in `S.trips:[{from,to}]`.
During a trip Today shows "Hotel room workout" with **Start workout** (saved as type `travel`, history label "Hotel room") and "Travelling until 24 February" with **End trip** (ends it as of yesterday, or removes it if it began today). The Push–Pull order is unaffected.

## 7. Progress

Switch **Weight | Lifts**.

**Weight**
- Large 7-day average (mean of weigh-ins in the 7 days up to today; with none, the 7 days up to the last weigh-in, with "Last weighed 9 days ago").
- Chart of the current season: dots for weigh-ins, a line for the 7-day average, x axis from season start to end, dashed line to the season target when set. In easy weeks and when the season has no weigh-ins yet, it still draws sensibly or shows a short empty message.
- Three figures: lost this season (average of weigh-ins in the season's first 14 days minus the current average; reads "gained" if negative), lost per week (straight-line trend over the last 28 days; needs 4 weigh-ins over 10 days, else "–"), left to goal.
- Goal bar from starting weight to goal, and "At this pace you reach 65 kg in late October." (early 1–10, mid 11–20, late 21+, with the year if it is not this year). Only when losing at least 0.1 kg a week; otherwise a neutral sentence. When reached: "Goal reached".
- No goal set: a "Set your goal" button to Settings in place of goal parts. Never NaN, Infinity or undefined.
- If the average has dropped less than 0.2 kg over 21 days (weigh-ins in both 7-day windows, and still above goal), a card suggests **one** change: whichever food check was ticked on the fewest days of the last 21, or steps if all three were ticked on at least 70%.

**Lifts**
- Exercise picker and chart of the heaviest set in each session, with "Personal best" and its value. Bodyweight exercises chart most reps.
- "First session to best" for exercises with 2 or more sessions, most-trained first, 6 then "Show all"; tapping one charts it.
- "Sets last week" bars by muscle group (last full Mon–Sun). Extras count in their own group.

## 8. Season

- Title, dates, and target if set.
- **Gym days**: 12 columns (weeks) of 4 cells filled from the bottom, current week outlined, "23 so far, 4 a week" (all gym days from season start to the day before the next season), and the streak.
- **Last week**: gym days of target, food checks of 21, average steps, change in 7-day average ("–" where there is no data).
- **The road ahead** ("The road to 65" when a goal is set): the season before the current one if it has workouts (gym days), the current one, and the next three, each with its own season's colour dot and its target if set.
- **Baseline and retest**: waist (cm), push-ups (max), 1 km time (mm:ss), start and end columns for this season, in a collapsed section. Stored in `S.checks[seasonId]`.

## 9. Settings

- **Goal**: goal weight, starting weight, and a target for the current season and the next three. Stored in `S.goal:{target,start,seasons:{"2027-spring":69}}`. All optional and empty at first. Starting weight, if empty, falls back to this season's baseline.
- Daily step goal.
- **Weekly plan**: for each day, remove an exercise, move it up, or add one. **Reset to default plan** (confirmed). Stored in `S.plan`.
- **Backup**: download file `fitdad-YYYY-MM-DD.json`, copy to clipboard, restore from a file or pasted text (confirmed; invalid text changes nothing and says so). Old Winter Arc backups restore correctly.
- Erase all data (confirmed twice).

## 10. App shell

Name FitDAD in the title, manifest and home screen. Icon: dumbbell above a moustache, dark brown on coral, as static PNGs (180, 192, 512) and `manifest.webmanifest`. `sw.js` makes the app open offline after one visit; when online the newest version is always used (network first for the app's own files). No other network requests.
