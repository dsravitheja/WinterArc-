# FitDAD decision log

Why FitDAD is the way it is. Agreed 31 December 2026, when Winter Arc became a year-round app.

**Who decided:** *You* = your explicit choice. *Approved* = proposed in the mockup or chat, and you accepted it. *Default* = chosen while building and not yet discussed; change any of these freely.

## 1. Direction

| Decision | Why | Who |
|---|---|---|
| Move from a one-off arc to repeating 12-week seasons | Keeps a goal and an end date without the app expiring | Approved |
| Weight and food come first, with the gym log supporting them | Food moves body weight more than lifting does | Approved |
| Remove work items | "Work related things need not be in this app" | You |
| Remove reading and the long weekly review | Hardly used. An automatic "Last week" summary replaces the review | Approved |
| Four gym days a week | Your target | You |
| Simple food check, no calorie counting | Quick enough to do every day | You |
| Keep steps | You plan to log them more regularly | You |
| Same repo, new branch | A new address would separate the app from your saved history | Approved |

## 2. Taste

### Name and voice

| Choice | Picked | Considered | Who |
|---|---|---|---|
| Name | **FitDAD**, with DAD in capitals | Arc, FitBud, FitDad | You |
| Icon | Dumbbell above a moustache, dark brown `#3a1008` on coral `#ff9a76` | Dumbbell above a smile (FitBud) | You |
| Icon through the year | Always coral, because phones don't recolour home screen icons | One per season | Default |
| Third season's name | Monsoon | Season 4 | Approved |
| October season's name | Winter Arc, to keep the original name alive | – | Approved |
| Tone | Short, plain, no guilt. "Untick what you don’t feel like" | – | Default |

### Colour
Each season has one ground colour, one strong accent, and tints of the two. You approved all four palettes.

| Season | Ground | Cards | Accent | Text | Idea |
|---|---|---|---|---|---|
| Spring | `#23101f` plum | `#341a2f` | `#ff9a76` coral | `#fdeff5` | Warm and fresh after winter |
| Summer | `#ffffff` white | `#fff2cc` | `#ffc21f` mango | `#2a1f08` | Bright, and the only light theme |
| Monsoon | `#08231f` deep green | `#103530` | `#b9e769` lime | `#eafaf3` | Wet leaves |
| Winter Arc | `#0d1220` navy | `#171f33` | `#7fe0d6` mint | `#eef2fc` | The original Winter Arc colours |

- The accent is kept for the main button, ticks, progress and chart lines, so it always means "do this" or "done". (Default)
- On Summer, accent-coloured text and chart lines are dark amber `#8a4f00`, since mango on white is too faint to read. (Default)
- The old blue-to-mint gradients are gone; colours are flat. (Approved in the mockup)
- Text was checked for a contrast of at least 4.5 to 1. (Default)
- There is no manual theme switch. The date decides. (Default)

### Type

| Choice | Picked | Why | Who |
|---|---|---|---|
| Font | **Barlow**, one family | Slightly condensed and sturdy, like gym plates and road signs, and its numbers read well at a glance | Approved in the mockup |
| Weights | 400, 500, 600, 700 | Bold for numbers and headings, regular for the rest | Default |
| Sizes | 44 px main weight, 32 px titles, 16 px body, 13–15 px notes | The number you came for is the largest thing on screen | Approved in the mockup |
| Loading | Stored inside the app | Works offline and contacts no outside service | Default |

### Shape and layout

| Choice | Picked | Who |
|---|---|---|
| Cards | Soft 18 px corners, no borders or shadows | Approved in the mockup |
| Buttons | One filled button per screen where possible, outlines for the rest, at least 44 px tall for sweaty thumbs | Approved in the mockup |
| Tabs | Today, Workout, Progress, Season | Approved in the mockup |
| Order on Today | Workout, weight, food, steps, sleep | Approved in the mockup |
| Workout | One exercise open at a time, the rest under "Up next" | Approved in the mockup |
| Icons | Simple line icons, no emoji | Approved in the mockup |
| Charts | One line, light grid, only the key value labelled | Approved in the mockup |
| Gym days | A 12-week grid that fills like stacked plates | Approved in the mockup |
| Date arrows, history, settings, plan editor | Not in the mockup; built in the same style | Default |

## 3. Training rules

| Rule | Why | Who |
|---|---|---|
| Add weight only when every planned set reaches the top of the range | Steady progress with good form | Approved |
| Dumbbells build to 15 reps before going up | 2.5 kg is a big jump on a light dumbbell | Approved |
| Leg press goes up 5 kg, everything else 2.5 kg | Usual machine and dumbbell steps | Default |
| Weeks 1–2 repeat your weights | Sets a fair baseline after the holidays | Approved |
| Week 12 is light, with a retest | Recovery before the next season | Approved |
| Easy weeks and week 12 use 2 sets | A real break without losing the habit | Default |
| No increase within 7 days after a trip | Eases you back in | Approved |
| Changes to a workout apply to that day only; extras count in their own muscle group | Freedom to mix without disturbing the plan | Approved |
| 90-second rest timer | Same as Winter Arc | Default |

## 4. Seasons and targets

| Rule | Why | Who |
|---|---|---|
| Seasons start on the first Monday of January, April, July and October | Full Monday–Sunday weeks that stay aligned every year | Default |
| 12 weeks, then an easy week or two until the next | Fills the calendar and gives a breather | Default |
| Streak needs 3 gym days a week, or 2 on trips and in easy weeks | The target stays 4, but one missed day doesn't wipe out a streak | Default |
| Travel mode: 2 workouts a week and 6,000 steps a day | Trips stop looking like failure | Approved |
| The 7-day average is the headline, not today's weight | Daily weight jumps around too much to judge | Approved |
| Finish date shows as early, mid or late in a month | An exact day would be false precision | Approved in the mockup |
| After 3 flat weeks, suggest exactly one change | One change is easier to keep than five | Approved |

## 5. Data and technical

| Decision | Why | Who |
|---|---|---|
| Data stays on the phone, with backup and restore. No account or sync | Simple and private. Can be revisited | Approved |
| Goals and body weights are typed into Settings, never stored in the repo | The repo is public | Default |
| Your original data is kept untouched beside the cleaned copy | A way back if the clean-up gets something wrong | Default |
| Duplicate exercise names are merged. "Dumbell chest push" is the Incline Dumbbell Crunch Press | You confirmed they are the same exercise | You |
| Weights above 250 kg in old data take the previous set's weight | Fixes one typing slip that would wreck a chart | Default |
| Old rear delt flys of 20 kg or more move to the machine version | Done on the pec fly machine, facing the seat | You |
| Plain files, no framework or build step | Easy to change and free to host | Default |
| Works offline; uses the newest version whenever online | Gyms have poor signal, and you never get stuck on an old version | Default |
| Steps are typed in | A web app can't read Apple Health | Approved |

## 6. Left for later

- Offer to swap out an exercise you keep skipping.
- Sync between devices.
- Try different food checks if these three stop being useful.
