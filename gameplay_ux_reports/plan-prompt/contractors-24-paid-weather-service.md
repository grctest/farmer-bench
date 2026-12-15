# Paid weather service - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-24-paid-weather-service.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The weather strip already shows today's hazards, work-window verdicts and a seeded 7-day outlook with estimate labels, the paid weather source is real ($20, zero lag, no owner-hours, 82% accuracy) and weather advice topics are grounded in engine weather, but there is no source comparison, no subscribe dialog with the fee and freshness window, no work-window planner with reasons, no alert cards naming affected fields and no forecast-versus-observed journal.

## What the prompt asks for

- Teach the forecast as a decision input for planting, spraying, irrigating and harvesting.
- Make the subscription cost, zero-day wait and three-day freshness window obvious.
- Show forecast quality honestly: usually right, but not the weather.
- Compare the paid service with the free extension bulletin and neighbour coffee on cost, lag and accuracy.
- Make heat, cold, storm and frost alerts land in the inbox and the work-window planner.
- Show that a forecast does not override actual weather; it only informs a decision.
- Provide the sources tray, forecast card, work-window planner, alert cards, sensor-quality note, freshness chip, weather journal, subscription receipt and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weather strip with today and outlook | yes | yes | partial | `weather-strip.tsx:26-181`; Manual card `weather-card.tsx:69-160` |
| Forecast labelled as estimate vs settled | yes | partial | partial | Per-day `est.`/`settled` and band `weather-strip.tsx:41-67,158-181`; Manual card has no estimate label `weather-card.tsx:104-130` |
| Work-window verdicts | partial | partial | partial | Today-only chips `weather-strip.tsx:140-160`; gate `work-windows.ts:304-330`; spray stop `field-desk.tsx:1050-1120,1290-1310` |
| Work-window planner for future days | no | no | no | "Today only - the engine publishes no future-day verdict" `weather-strip.tsx:153-156`; `WorkWindowStrip` exists only for perennials `work-window-strip.tsx:14-64`, `perennial-desk.tsx:482` |
| Compare paid/bulletin/coffee sources | no | no | no | Source rows exist `info-network.ts:56-74,126-134`; only a table in the Info desk `info-desk.tsx:1670-1790` |
| Subscribe dialog with fee and freshness | no | no | no | `weather_premium` in the catalog `info-subscriptions.ts:47-58`; subscribe button in the shelf `info-desk.tsx:1540-1620` shows price and term only |
| Alerts with affected fields and action | partial | partial | no | Alerts list in journal `journal-panel.tsx:85-140,488+`; field risk chips `field-desk.tsx:248`, `crop-plan.ts:201-450`; weather strip shows lightning only `weather-strip.tsx:117-120` |
| Heat/cold index | no | no | no | Not published in the weather view; the advice topic exists `info-advice.ts:73-80` |
| Frost/storm advice grounded in weather | partial | partial | partial | `weatherAdviceGround` `info-advice.ts:104-150`; paid read stages a signal `665-680`; consumed by the work-order gate per the tool description `272` |
| Freshness chip and stale refusal | partial | partial | no | Signal expiry returned `info-advice.ts:730-800`; no UI chip; the Info read card shows an expiry day `info-desk.tsx:1878-1880` |
| Forecast accuracy journal | no | no | no | No forecast-vs-observed weather surface; the forecast-skill audit covers submitted forecasts `info-desk.tsx:2050-2100` |
| Subscription receipt | partial | partial | no | Generic action receipt `action-dialog.tsx:883-980`; no fee/period/first-fresh/stale-date receipt |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- No source comparison card and no "Go pro?" entry point. The weather strip (`weather-strip.tsx:26-181`) never mentions the paid service; the subscription shelf lives two desks away in Info (`info-desk.tsx:1540-1620`).
- No subscribe dialog. The subscribe action is a generic form; the $20 fee, zero lag, no owner-hours and three-day window are never presented as one deal before payment.
- No work-window planner. The engine publishes today's verdict only (`weather-strip.tsx:153-156`), and the only future-aware strip is the perennial calendar (`perennial-desk.tsx:482`). Spraying, planting, irrigating and harvest have no task-by-day table with green/amber/red reasons.
- The Manual weather card hides the reason in a `title` attribute: `{key}: {window['status']}` with the code as a tooltip (`weather-card.tsx:136-155`), while the Guided strip maps causes (`weather-strip.tsx:30-38`).
- No alert cards. Weather alerts appear as generic journal alert rows (`journal-panel.tsx:488+`) with no affected-field list, no recommended action and no link to a planner.
- No heat/cold index readout. The topics exist (`info-advice.ts:73-80`) but the weather strip has no index and no explainer.
- No sensor-quality note. Sensor coverage is shown in the Info desk (`info-desk.tsx:1500-1540`) but never beside the forecast it would improve.
- No freshness chip and no stale refusal in the UI, even though the signal carries `signalExpiry` (`info-advice.ts:730-800`).
- No forecast-accuracy journal. Observed weather is displayed today but not stored against the forecast that predicted it.
- Subscription state is a shelf badge (`info-desk.tsx:1540-1620`), not a forecast header line with days remaining.

## Proposed UX

- **Weather strip, three layers:** today (observed chips + work windows with a cause word), the 7-day forecast (already good), and one `Go pro?` line at the bottom with the source comparison collapsed behind it.
- **Sources tray:** three cards - Paid ($20, instant, usually right), Extension bulletin (free, three-day lag, solid), Neighbour coffee (free, one-day lag, hit or miss) - each with a "what you get" line and a `Subscribe` or `Ask` button that states its cost.
- **Subscribe dialog:** `$20 for the season · no wait · no owner-hours · useful 3 days per read`, the comparison beside it, a `what it does not do` note ("it does not change the weather; it informs the decision"), then a receipt with fee charged, period covered, first fresh day and the date the forecast goes stale, plus `View forecast` and `Done`.
- **Work-window planner:** a table of tasks (plant, spray, irrigate, harvest) × the days the engine publishes, each cell green/amber/red with a one-line reason and a `Book crew` action. Future days are marked `estimate` until the engine publishes a verdict; never invent one.
- **Alert cards:** frost, storm, extreme heat and cold, each naming the affected fields, the recommended task and a `Plan around it` link, with dismiss/snooze that never removes it from the planner.
- **Forecast reader:** each day expands to a short explanation (temperature band, rain, wind, index, work-window badge) and its unit header once per column.
- **Accuracy journal:** forecast versus observed, per day, with a plain "the forecast is a probability" footer.
- Primary flow: notice a window or alert → compare sources → subscribe → read forecast → plan work → check whether it held.

## Data and server needs

- The weather view must keep publishing the per-day band and estimate flag (`weather-strip.tsx:41-67` already reads them); the planner must not infer future work-window verdicts the engine does not publish (`weather-strip.tsx:153-156`).
- Project the paid weather signal: `signalRef`, `dueAt`, `expiresAt`, `signalExpiry`, the frost/storm fields and the confidence band from `info-advice.ts:665-680,730-800` into the weather strip context.
- Add an observed-versus-forecast history (day, forecast min/max, observed min/max, band hit) to the weather desk projection; nothing in `src/_elysia/app/src` publishes it today.
- Expose the subscription state, expiry and covered sources in the weather header (`info-subscriptions.ts:47-58`; the Info shelf reads them from records).
- Heat/cold index is engine-owned and not in the weather view; either publish it or the card must say `index not published`.
- Map `WORK_WINDOW_CLOSED`, `TRAFFICABILITY`, `LIGHTNING_WINDOW` and `SMOKE_RESTRICTED` (`work-windows.ts:14-40`) to cause copy with the next action.

## Accessibility

- The forecast strip is a table for screen readers: each day read as date, temperature, rain, wind and window.
- Alerts pair icon, text and colour; colour is never the only signal.
- The work-window table sorts by task and day with labelled columns; each cell is focusable with its full reading in the accessible name.
- Reduced motion keeps any weather animation static and readable; meaning never depends on it.
- At 360 px the day strip scrolls as a labelled region with no page-wide overflow and the planner becomes one card per task; subscribe and dismiss controls are 44 px.
- Axe-clean with the subscribe dialog open; `Subscribe` is the button's visible text and accessible name.

## Player mental model and learnability

- **Prerequisites:** the student reads the weather strip, knows a work window gates planting, spraying, irrigation and harvest, and has seen a forecast miss.
- **Likely misconception:** a forecast is the weather. Each day is marked as a probability and observed weather stays visually separate from the forecast.
- **First success:** compare the three sources, subscribe for $20, and plan one spray into a green work window the same day.
- **Teaching order:** the weather strip, source comparison, work windows, frost and storm alerts, heat and cold indices, the accuracy journal.
- **Safe practice:** the free sources stay available, and a planned task can be rescheduled without a penalty.

## Usability risks

- **Spraying on a stale forecast** - prevention: the chip says "stale since June 12" and the planner refuses the window; recovery: one-click renewal and re-plan.
- **Reading a green window as no risk** - prevention: each window states its reason and remaining risk; recovery: the alert card links to the affected fields.
- **Paying twice** - prevention: the subscribe button shows the active period; recovery: a duplicate attempt opens the existing subscription with no charge.
- **A missing value read as "no risk"** - prevention: a day with no reading says "not forecast yet", never a blank or a zero; recovery: the strip says when the forecast will arrive.
- **Alert fatigue** - prevention: one loud alert at a time with a snooze, the rest stay in the list; recovery: snoozing never removes an alert from the planner.

## Emotional experience and pacing

- **Before:** morning-ritual curiosity, a glance at the sky strip.
- **During:** a calm, quick decision - is this window good enough to commit the crew?
- **After:** confidence when the window holds; honest acceptance when the forecast misses.
- **Peak and ending:** a frost alert resolving into a saved field is the peak; the weekly accuracy journal is the ending. Remove alarm fatigue from repeated alerts.

## Juice and feedback moments

- **Work window turns green** (level 2): the row fills with the task chip and the reason line; reduced motion: colour plus the text label; sound: none.
- **Frost alert** (level 3, earned): the alert card settles once and the affected field tiles take a frost tint; reduced motion: static badge and field list; sound: opt-in bell.
- **Forecast accuracy review** (level 1): the journal lines up predicted and observed temperature rows; reduced motion: the same table values; sound: none.

## Open questions

- Is $20 per season low enough to subscribe without hesitating, yet high enough to feel real?
- Do students read the heat/cold index, or only the work-window colour?
- Should a missed frost alert appear before or after the field damage is visible?

## Acceptance criteria

- [ ] A student can compare the three weather sources on cost, lag and accuracy.
- [ ] The subscription fee, zero lag and three-day freshness are shown before subscribing.
- [ ] A frost or storm alert names the affected fields and a recommended action.
- [ ] A stale forecast cannot be used as if it were fresh.
- [ ] The work-window planner explains why a window is green, amber or red, and never invents a future verdict.
- [ ] The journal shows forecast versus observed so reliability can be judged.
- [ ] Free sources remain usable without the subscription.
- [ ] Every reading carries its unit, and a day with no forecast says so instead of showing zero.
- [ ] No raw tool name, task code or JSON appears on the weather strip or planner.
- [ ] A 360 px render of the planner has no page-wide horizontal overflow, and axe reports no serious or critical violations with the subscribe dialog open.
- [ ] A test would fail if a stale signal could still book a crew or if the fee were charged twice.

## Core dependencies (out of scope)

- The weather simulation and the accuracy/bias draw.
- The multiplier chain from sensor, subscription and advice quality; the UI can show a quality meter but not invent the numbers.
- The work-window gating rules in the scheduler.
- The subscription settlement and freshness clock.
