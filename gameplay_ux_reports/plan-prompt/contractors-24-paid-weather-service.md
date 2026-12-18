# The paid weather service - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-24-paid-weather-service.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with an unusually honest weather surface but no paid-service product. The `WeatherStrip` publishes today's hazards and work-window verdicts with a cause for each code (e.g. "closed — ground too wet") (`src/_astro/src/components/game/weather-strip.tsx:25-41`, `:103-170`), a 7-day outlook whose cells carry temperature in °C, rain in mm, an 80% band and an explicit "est."/`settled` tag (`:43-68`, `:176-184`), and it plainly says "Today only — the engine publishes no future-day verdict" (`:163-168`). The Info desk publishes subscription plans and "Your subscriptions" with term, expiry, days left, lag reduction and cost (`src/_astro/src/components/game/info-desk.tsx:1154-1162`, `:1551-1650`; `src/_astro/src/game/sensor-plan.ts:200-238`, `:287-338`). What is missing is the *service comparison and decision ritual*: there is no "Go pro?" card on the weather strip, no side-by-side paid/bulletin/coffee tray, no $20 subscribe dialog with zero lag and a three-day freshness chip, no work-window planner table by task with green/amber/red reasons, no alert cards with affected fields, and no forecast-vs-observed accuracy journal. Forecast is correctly shown as an estimate — but never sold as a choice.

## What the prompt asks for

- Forecast value as a decision input for planting, spraying, irrigating and harvesting.
- Subscription cost ($20), zero-day wait and three-day freshness obvious before subscribing.
- Honest quality: paid service usually right, but not the weather.
- Compare paid vs free bulletin vs neighbour coffee on cost, lag and accuracy.
- Heat, cold, storm and frost alerts in the inbox and work-window planner.
- Show that a forecast does not override actual weather.
- Weather sources tray, forecast card, work-window planner, alert cards, sensor-quality note, freshness chip, weather journal.
- Subscribe/render/plan/check-alerts/review-accuracy verbs; subscribe receipt with fee, period and first fresh day.
- AI cockpit job card with subscription state, confidence and planting/spraying decision.
- Accessibility: forecast strip as a table in screen readers, icon+text+colour alerts, keyboard cells, 360 px scroll region with no page overflow, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weather strip with today + 7-day outlook | yes | partial | no | `weather-strip.tsx:103-192`; `DayCell` `:43-68` |
| Units on every reading (°C, mm, band) | yes | partial | no | `DayCell` `°/mm` `:50-58`; "band n/p" `:55-57` |
| Estimate vs settled labelling | yes | partial | no | "est."/`settled` tag `:59-65`; `EST_TITLE` `:6-7` |
| Work-window verdicts with causes | partial | partial | no | `WINDOW_CAUSE` `:25-31`; verdict chips `:154-170` |
| Future-day verdict / planner table | no | no | no | "Today only — the engine publishes no future-day verdict" `:163-168` |
| "Go pro?" / source comparison tray | no | partial | no | subscription shelf `info-desk.tsx:1551-1650`; no comparison on strip |
| $20 fee / zero lag / 3-day freshness in subscribe dialog | no | partial | no | cost/term fields `sensor-plan.ts:287-297`; no subscribe dialog |
| Freshness chip ("stale, subscribe again") | no | no | no | "Expires day N" `info-desk.tsx:1880-1883`; `daysLeft` `sensor-plan.ts:321-322` |
| Frost/storm/heat/cold alert cards with fields | no | partial | no | hazard chips (heat dome, smoke, lightning) `weather-strip.tsx:105-152`; no alert cards |
| Sensor-quality meter | no | partial | no | source/noise fields `sensor-plan.ts:200-238`; `info-desk.tsx:1620-1649` |
| Forecast-vs-observed journal | no | no | no | no accuracy journal; forecast is labelled estimate only |
| Subscribe receipt | no | no | no | generic receipt `action-dialog.tsx:115`, `:493`; no subscribe-specific lines |
| Free sources remain available | partial | partial | no | source catalog `info-desk.tsx:1690-1783`; no subscription gating |
| AI subscription/confidence/decision job | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |

## Gaps

- No service choice on the weather surface. The strip has no "Go pro?" card and no paid/bulletin/coffee comparison; subscriptions live in the Info desk (`info-desk.tsx:1551-1650`) with no $20 framing, zero-lag promise or "usually right" band.
- No subscribe dialog with the deal. `sensor-plan.ts:200-238` publishes cost, duration and lag reduction, but there is no dialog showing "$20, zero lag, no owner-hours, 3-day useful window" before payment and no receipt ("fee charged, period covered, first fresh day, stale date").
- No work-window planner. The strip says verdicts are "Today only" (`weather-strip.tsx:163-168`); `workWindowState`/`workWindowText` (`src/_astro/src/game/work-window.ts:58-134`) exist but are not joined to tasks (plant/spray/irrigate/harvest) with green/amber/red reasons and a "book crew" action.
- No freshness chip with the word "stale." `sensor-plan.ts:321-322` computes `daysLeft` and the Info desk says "Expires day N" (`info-desk.tsx:1880-1883`), but no chip refuses a stale forecast for a window recommendation.
- No alert cards with affected fields. The strip shows heat-dome arming, spike probability, smoke index and lightning (`weather-strip.tsx:123-151`) as chips only; there is no frost/storm/heat alert in the inbox with a recommended task and dismiss/snooze.
- No sensor-quality meter and no accuracy journal, so the "forecast is probability, not weather" lesson cannot be reviewed over time.
- No forecast-vs-observed comparison; the strip's "est." tag (`:59-65`) is the only uncertainty cue.
- No AI weather-service job card (`decision-trace-panel.tsx:86-103`).

## Proposed UX

- **"Go pro?" card on the weather strip** linking to a **sources tray**: Paid ($20, instant, usually right), Extension bulletin (free, three-day lag, solid), Neighbour coffee (free, one-day lag, hit or miss), each with a plain "what you get" line and a "what you do not get" line. Reuse the source-catalog pattern from `info-desk.tsx:1696-1783`.
- **Subscribe dialog**: period picker (season or shorter), "$20" on the button itself, zero lag, no owner-hours, three-day useful window, comparison with free sources, cash before → after; receipt with fee, period covered, first fresh day and the date it goes stale, with "View forecast" and "Done."
- **Forecast card** (reuse `DayCell`, `weather-strip.tsx:43-68`): each day expands into a short explanation; keep the `est.`/`settled` tag and the 80% band, and add a "not forecast yet" state instead of a blank or zero.
- **Work-window planner** (new): a table of plant/spray/irrigate/harvest by day with green/amber/red windows, the reason from `WINDOW_CAUSE`, remaining risk and a "Book crew" action. Use `workWindowText` (`work-window.ts:120-134`) for the screen-reader reading and refuse stale forecasts with a one-click renewal.
- **Alert cards**: frost, storm, extreme heat and cold, each naming affected fields, a recommended task and dismiss/snooze; keep one loud alert at a time and never remove the snooze from the planner.
- **Sensor-quality meter**: a simple quality meter (from `sensor-plan.ts:200-238`) with a plain explainer that source quality and on-farm sensors matter — no formula.
- **Weather journal**: forecast versus observed by day, so reliability can be judged; a missed frost is recorded honestly, with no blame.
- **AI cockpit**: job card with subscription state, forecast confidence and the planting/spraying decision, at level 0-1.

## Data and server needs

- Publish a source-comparison projection with cost, lag, plain-language accuracy and a "what you get" line; the strip currently has no such data (`weather-strip.tsx:103-192`).
- Publish a subscribe preview with $20, zero lag, no owner-hours, a three-day window and the comparison; `sensor-plan.ts:200-238` has cost/term/lag reduction but no dialog projection.
- Publish future-day verdicts per task so a work-window planner can exist; the strip explicitly says only today is published (`weather-strip.ts:163-168`).
- Publish alert cards with affected field names, recommended task and snooze state; today only hazard chips exist (`weather-strip.ts:123-151`).
- Publish a freshness state with the word "stale" and an exact date from `daysLeft` (`sensor-plan.ts:321-322`).
- Publish a sensor-quality meter from published noise/source fields (`sensor-plan.ts:200-238`) without inventing numbers.
- Publish forecast-vs-observed pairs for the accuracy journal.
- Redaction: field/task ids are hover titles; labels are field names and task verbs.

## Accessibility

- Keyboard path: weather strip → "Go pro?" card → sources tray → subscribe dialog; each forecast day is a focusable cell with its full reading in the accessible name (date, °C, mm, window). Escape closes the dialog and returns focus to the "Go pro?" card (`action-dialog.tsx:264`, `:312-314`).
- Forecast strip is a table in screen readers; `DayCell`'s band and `est.` tag need text equivalents (`weather-strip.tsx:54-65`).
- Alerts pair icon, text and colour; work-window table sorts by task/day with labelled columns and uses `workWindowText` (`work-window.ts:120-134`).
- Reduced motion keeps weather animation static and readable. At 360 px the day strip scrolls as a labelled region with no page-wide horizontal overflow, and the work-window table becomes one card per task; subscribe/dismiss controls are 44 px targets.
- Axe clean with the subscribe dialog open; "Subscribe" reads exactly as its visible text.

## Player mental model and learnability

- **Prerequisites:** the student reads the weather strip, knows a work window gates planting/spraying/irrigation/harvest, and has seen a forecast miss.
- **Likely misconception:** a forecast is the weather. Each day is already marked `est.` with a band (`weather-strip.tsx:54-65`) — good — but the paid/free distinction and the freshness rule are absent, so the service lesson cannot land.
- **First success:** compare the three sources, subscribe for $20, and plan one spray into a green work window the same day.
- **Teaching order:** weather strip → source comparison → work windows → frost/storm alerts → heat/cold indices → accuracy journal.
- **Safe practice:** free bulletin and neighbour coffee stay available, and a planned task can be rescheduled without penalty.

## Usability risks

- **Spraying on a stale forecast** - prevention: chip reads "stale, subscribe again" and planner refuses the window; recovery: renew in one click and re-plan.
- **Reading a green window as no risk** - prevention: window states its reason and remaining risk; recovery: alert card links to affected fields.
- **Paying twice** - prevention: subscribe button shows the active period; recovery: duplicate attempt opens the existing subscription with no charge.
- **A missing value read as "no risk"** - prevention: a day with no reading says "not forecast yet," never blank or zero; recovery: strip explains when the forecast will arrive.
- **Alert fatigue** - prevention: one loud alert at a time with snooze; recovery: snoozing never removes it from the planner.
- **Trust risk — forecast treated as settled weather** - prevention: keep `est.` tags and band text (`weather-strip.tsx:59-65`), label the paid service "usually right"; recovery: journal shows forecast vs observed.

## Emotional experience and pacing

- **Before:** morning-ritual curiosity, a glance at the sky strip.
- **During:** a calm, quick decision — is this window good enough to commit the crew?
- **After:** confidence when the window holds; honest acceptance when the forecast misses.
- **Peak and ending:** a frost alert resolving into a saved field is the peak; the weekly accuracy journal is the ending. Remove alarm fatigue from repeated alerts.

## Juice and feedback moments

- **Work window turns green** (level 2): the row fills green with the task chip; reduced motion: colour plus a text label; sound: none.
- **Frost alert** (level 3): the alert card pulses once and field tiles take a frost tint; reduced motion: static badge and field list; sound: opt-in bell.
- **Forecast accuracy review** (level 1): the journal lines up predicted and observed temperatures; reduced motion: same table values; sound: none.

## Open questions

- Is $20 per season low enough to subscribe without hesitating, yet high enough to feel real?
- Do students read the heat/cold index, or only the work-window colour?
- Should a missed frost alert appear before or after the field damage is visible?

## Acceptance criteria

- [ ] A student can compare three weather sources on cost, lag and accuracy.
- [ ] The subscription fee, zero lag and three-day freshness are shown before subscribing.
- [ ] A frost or storm alert names affected fields and a recommended action.
- [ ] A stale forecast cannot be used as fresh and offers one-click renewal.
- [ ] The work-window planner explains why a window is green, amber or red.
- [ ] The journal shows forecast vs observed; free sources remain usable.
- [ ] Every irreversible action has a preview and confirmation; no raw tool name, task code or JSON appears.
- [ ] Every reading carries its unit and a day with no forecast says so instead of zero.
- [ ] The $20 fee, zero lag and three-day freshness are visible in the subscribe dialog before payment.
- [ ] At 360 px the planner has no page-wide horizontal overflow and axe is clean with the subscribe dialog open.
- [ ] A test would fail if the "Today only" limitation silently became a future-day promise without engine support.

## Core dependencies (out of scope)

- The weather simulation and accuracy/bias draw are engine-owned; the UI shows the published band and `est.` tag (`weather-strip.tsx:43-68`).
- The multiplier chain from sensor, subscription and advice quality; the UI can show a quality meter but not invent numbers (`sensor-plan.ts:200-238`).
- Work-window gating rules are in the scheduler; the subscription settlement and freshness clock are engine truth. Today the engine publishes no future-day verdict (`weather-strip.tsx:163-168`), so the planner must not fabricate one.
