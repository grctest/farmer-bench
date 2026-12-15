# The paid weather service - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-24-paid-weather-service.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the morning ritual of a farmer checking the sky before committing a crew: a paid forecast that is fast and usually right, a free bulletin that is slower, and a neighbour's guess that is free and often wrong.

## Goals

- Teach the value of a forecast as a decision input for planting, spraying, irrigating and harvesting.
- Make the subscription cost, the zero-day wait and the three-day freshness window obvious.
- Show forecast quality honestly: the paid service is usually right, but it is not the weather.
- Compare the paid service with the free extension bulletin and neighbour coffee on cost, lag and accuracy.
- Make heat, cold, storm and frost alerts land in the inbox and in the work-window planner.
- Show that a forecast does not override the actual weather; it only informs a decision.

## Where it appears

- **Guided Farm:** the weather strip's "Go pro?" card, the Today card when a storm or frost alert arrives, and the work-window planner on the Field card.
- **Manual:** the Advisors panel, the forecast reader, the work-window table and the action palette entries for subscribe, read forecast and plan work.
- **AI cockpit:** a Weather Service job card with the subscription state, the forecast confidence and the model's planting or spraying decision.

## Core loop

1. **Notice.** A work window is coming, or a storm/frost alert appears on the weather strip.
2. **Choose.** The player compares the paid forecast with the free bulletin and coffee, weighing cost against accuracy and speed.
3. **Confirm.** The subscribe dialog shows $20, zero wait, no owner-hours and the three-day useful window.
4. **See.** The forecast card shows today and the next days, work windows, heat/cold indices and alert badges.
5. **Do next.** The player plans a spray, a harvest or an irrigation around the window, then checks whether the forecast held.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare weather sources | Weather strip → Sources | none | Paid, bulletin and coffee side by side on cost, lag and accuracy |
| Subscribe | Advisor card → Subscribe | Season or period | Subscription active with fee preview |
| Read forecast | Weather strip or Advisors → Forecast | Day range | Forecast, work windows, indices and alerts |
| Plan work around it | Field card → Work window | Task, date | Recommended window with weather risk |
| Check alerts | Inbox / weather strip | none | Frost, storm, heat and cold alerts |
| Review forecast accuracy | Weather journal | Past days | Forecast versus what happened |

- **Subscribe control:** a period picker (season or shorter period) with the $20 fee shown on the button itself, no owner-hours, and a cancel path that states what happens to the remaining days.
- **Pickers over ids:** fields and tasks are chosen by name from the farm's own list; no field id or task code is shown as a label.
- **Units:** temperature in °C, rain in mm, wind in km/h, indices as a labelled 0-10 scale - every number carries its unit and the forecast strip shows the unit header once per column.

## Screens and panels

- **Weather sources tray.** Paid ($20, instant, usually right), Extension bulletin (free, three-day lag, solid), Neighbour coffee (free, one-day lag, hit or miss), with a plain "what you get" line on each.
- **Forecast card.** A day-by-day strip with temperature, rain, wind, heat/cold index and a work-window badge. Each day expands into a short explanation.
- **Work-window planner.** A table of tasks (plant, spray, irrigate, harvest) with green/amber/red windows, the reason and a "book crew" action.
- **Alert cards.** Frost, storm, extreme heat and cold, each with the affected fields, the recommended action and a dismiss/snooze option.
- **Sensor quality note.** A plain explainer that the forecast is better with good on-farm sensors and that subscription and source quality also matter; shown as a simple quality meter, not a formula.
- **Freshness chip.** "Fresh, 3 days left", "Use today", "Stale, subscribe again".
- **Weather journal.** Forecast versus observed, so the student can judge reliability.

## Feedback and consequences

- The subscription fee is charged once per period and shown in the ledger; the player can cancel and the UI says what happens to the remaining days.
- Alerts are actionable: each names the fields and a recommended task, and links to the work-window planner.
- A forecast that misses is shown honestly in the journal, with a reminder that a forecast is a probability.
- A stale forecast is visually distinct and cannot be used for a work-window recommendation.
- The free alternatives remain available when the paid service is not subscribed.
- **Subscription receipt:** subscribing ends in an in-dialog receipt - fee charged, period covered, first fresh day, and the freshness date the forecast goes stale - with "View forecast" and "Done".
- **Deal before commitment:** the subscribe dialog shows the $20 fee, zero lag, no owner-hours, the three-day useful window and the comparison with the free sources before the player pays.

## Progression and unlocks

- The weather service appears after the first full planting lesson.
- Work-window planning unlocks with the first spray or harvest decision.
- Heat and cold index explainers unlock after the first extreme-weather event.
- The forecast-accuracy journal unlocks after the first week of paid forecasts.

## Failure and recovery

- **Not enough cash:** the card offers the free sources and explains the trade-off.
- **Stale forecast:** the UI offers a renewal and marks the old one as expired.
- **Wrong forecast:** the journal records it and the game does not blame the player for a weather surprise.
- **Alert with no field:** the alert says it does not affect the farm.
- **Duplicate subscription:** a plain message and no double charge.

## Workers and automation

- Automation can set "alert me before a frost" or "only spray when the work window is green", with a preview of the trigger.
- A foreman duty can plan the crew around the forecast and ask for approval when the window is amber.
- The AI cockpit can run a "plant today or wait?" job citing the forecast.

## Accessibility and comfort

- The forecast strip is a table in screen readers, with each day read as date, temperature, rain and window.
- Alerts pair icon, text and color; the color is never the only signal.
- The work-window table sorts by task and day with labeled columns.
- Reduced motion keeps the weather animation static and readable.
- The forecast strip and work-window table are keyboard navigable: each day is a focusable cell with its full reading in the accessible name, and the subscribe dialog traps focus and returns it to the "Go pro?" card on close.
- At 360 px the day strip scrolls as a labelled region with no page-wide horizontal overflow, and the work-window table becomes one card per task; subscribe and dismiss controls are 44 px targets.
- Axe reports no serious or critical violations on the weather strip with the subscribe dialog open; "Subscribe" reads exactly as the button's visible text.

## Player mental model and learnability

- **Prerequisites:** the student reads the weather strip, knows a work window gates planting, spraying, irrigation and harvest, and has seen a forecast miss.
- **Likely misconception:** a forecast is the weather. Each day on the forecast card is marked as a probability and observed weather stays visually separate.
- **First success:** compare the three sources, subscribe for $20, and plan one spray into a green work window the same day.
- **Teaching order:** the weather strip, source comparison, work windows, frost and storm alerts, heat and cold indices, the accuracy journal.
- **Safe practice:** the free bulletin and neighbour coffee stay available, and a planned task can be rescheduled without a penalty.

## Usability risks

- **Spraying on a stale forecast** - prevention: the freshness chip reads "stale, subscribe again" and the planner refuses the window; recovery: renew in one click and re-plan.
- **Reading a green window as no risk** - prevention: the window states its reason and remaining risk; recovery: the alert card links to the affected fields.
- **Paying twice** - prevention: the subscribe button shows the active period; recovery: a duplicate attempt opens the existing subscription with no charge.
- **A missing value read as "no risk"** - prevention: a day with no reading says "not forecast yet", never a blank or a zero; recovery: the strip explains when the forecast will arrive.
- **Alert fatigue from repeated banners** - prevention: one loud alert at a time with a snooze, and the alert list keeps the rest; recovery: snoozing never removes the alert from the planner.

## Emotional experience and pacing

- **Before:** morning-ritual curiosity, a glance at the sky strip.
- **During:** a calm, quick decision - is this window good enough to commit the crew?
- **After:** confidence when the window holds; honest acceptance when the forecast misses.
- **Peak and ending:** a frost alert resolving into a saved field is the peak; the weekly accuracy journal is the ending. Remove alarm fatigue from repeated alerts.

## Juice and feedback moments

- **Work window turns green** (level 2): the row fills in green with the task chip; reduced motion: colour plus a text label; sound: none.
- **Frost alert** (level 3): the alert card pulses once and field tiles take a frost tint; reduced motion: static badge and field list; sound: opt-in bell.
- **Forecast accuracy review** (level 1): the journal lines up predicted and observed temperatures; reduced motion: the same table values; sound: none.

## Open questions

- Is $20 per season low enough to subscribe without hesitating, yet high enough to feel real?
- Do students read the heat/cold index, or only the work-window colour?
- Should a missed frost alert appear before or after the field damage is visible?

## Acceptance criteria

- [ ] A student can compare the three weather sources on cost, lag and accuracy.
- [ ] The subscription fee, zero lag and three-day freshness are shown before subscribing.
- [ ] A frost or storm alert names the affected fields and a recommended action.
- [ ] A stale forecast cannot be used as if it were fresh.
- [ ] The work-window planner explains why a window is green, amber or red.
- [ ] The journal shows forecast versus observed so reliability can be judged.
- [ ] Free sources remain usable without the subscription.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, task code or JSON appears on the weather strip or planner.
- [ ] Every reading carries its unit, and a day with no forecast says so instead of showing zero.
- [ ] The $20 fee, zero lag and three-day freshness are visible in the subscribe dialog before payment.
- [ ] A stale forecast is refused by the planner and offers a one-click renewal.
- [ ] A 360 px render of the planner has no page-wide horizontal overflow, and axe reports no serious or critical violations with the subscribe dialog open.

## Core dependencies (out of scope)

- The weather simulation and the accuracy/bias draw.
- The multiplier chain from sensor, subscription and advice quality; the UI can show a quality meter but not invent the numbers.
- The work-window gating rules in the scheduler.
- The subscription settlement and freshness clock.
