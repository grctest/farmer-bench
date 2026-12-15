# Smoke-lightning work window farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md`. Focus: the Guided Farm morning ritual of one consolidated work-window verdict built from smoke and lightning, and the plan that reshuffles around it.

## Player fantasy

The farm decides its day in the first ten minutes: you stand in the yard, smell smoke, watch the horizon, and the work window tells you what the day will allow. You want one honest verdict - open, restricted or closed - that you can plan around, and a queue that reshuffles itself instead of silently losing a harvest day.

## Goals

- **One consolidated verdict per day**, with the two causes named separately: the smoke index and the lightning probability.
- **Allowable tasks listed plainly:** what spray, harvest and outdoor crew work can happen today.
- **Real gates:** smoke blocks spray and outdoor work; lightning closes harvest and crew safety.
- **Night advance:** tomorrow's window and its alerts update each night so restrictions track the season.
- **Scheduling response:** blocked work orders can be rescheduled, and they settle when the window reopens.
- **Crew safety as a first-class consequence**, not a footnote to crop loss.
- **Learn the ledger:** the season recap shows lost hours against yield and safety outcomes.

## Where it appears

- **Guided Farm:** the Morning Window card on the Crop desk and Weather strip - a verdict pill, two cause rows, task chips for spray, harvest and crew, an alert inbox, and the plan queue with blocked chips and reasons. The harvest dialog repeats the window before dispatch.
- **Manual:** the work-window read and work-order forms; the verdict and each cause are fields with units.
- **AI cockpit:** the window verdict call, blocked or rescheduled orders, and the state deltas after each night.

## Core loop

1. **Notice** the Morning Window: verdict, smoke index, lightning probability and the allowed task chips.
2. **Choose** an allowed job - or hold one - with the queue showing what waits behind the window.
3. **Confirm** the dispatch with the window and its closing time in view.
4. **See** the job settle before the window closes, or the block with its reason and the next open window.
5. **Replan** the queue at nightfall, when tomorrow's window and alerts arrive.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read today's window | Crop desk | - | Verdict, both causes, allowed task chips |
| Open a cause | Smoke row / Lightning row | - | Index or probability, threshold, what it closes |
| Schedule a job | Queue > Add | Job, field, crew | Work order placed in the open window |
| Hold a job | Queue chip | Job | Order waits with its reason and next window |
| Advance the night | Night button | - | Tomorrow's window and alerts |
| Replan the queue | Queue > Replan | Order list | Blocked orders moved to the next open window |
| Open an alert | Alert inbox | Alert | Affected jobs and the next window |

- Queue > Add controls: the job is a picker of work orders with their task type, the field is a picker with name and acres, and the crew is a picker grouping available, busy and off-shift with a reason under each; the window the order will use is shown read-only with its closing estimate, and no job or field id is typed.

## Screens and panels

- **Morning Window card:** a verdict pill (Open / Restricted / Closed) with the date, the two cause rows and the task chips; restricted chips say which cause is holding them.
- **Cause rows:** smoke index against its restriction threshold, lightning probability with its uncertainty, each with a one-line "what this closes".
- **Task chips:** Spray, Harvest, Crew - allowed, restricted or closed, with icon plus text.
- **Plan queue:** each order shows its window state, the blocking cause and the next window it can use.
- **Alert inbox:** overnight window changes, a closing window, and a reopened window for waiting orders.
- **Season hours ledger:** open hours, restricted hours and closed hours, with what they cost in the recap.
- **Empty state:** "No restrictions today. Both causes are below their thresholds - spend the window on the work that waits longest."

## Feedback and consequences

- **Before commitment:** the verdict, the cause that governs the job, the allowed task list and the window's closing estimate - with the closing time labeled as an estimate.
- **After commitment:** a settle receipt for a completed job, or a block card naming the cause and the next window; the queue updates in place.
- **Warnings:** a window about to close, lightning rising while a harvest is running, smoke crossing the restriction index overnight.
- **Never hide:** which cause closed the window, the uncertainty in tomorrow's window, or the hours a blocked order has already lost.

- **In-dialog receipt:** a dispatched job ends on a receipt inside the dialog - the job, the window it used, the hours consumed and any block with its cause - with "Schedule another" and "Done"; a blocked order keeps its line in the queue.

## Progression and unlocks

- **New player:** one task type and one cause - a smoke-restricted spray day teaches the verdict.
- **Mid game:** both causes at once, with harvest and crew competing for the same open window.
- **Later:** multi-day planning, alerts, and a season ledger that makes lost hours visible.

## Failure and recovery

- "Spray is closed today: the smoke index is above the restriction threshold." -> Hold and use the next open window.
- "Lightning risk closed the window for harvest. The crew is not sent to the field." -> Reschedule harvest and check the crew card.
- "Tomorrow's window is an estimate and may change overnight." -> Show the band, not a fixed verdict.
- "No window is published yet for the day after tomorrow." -> Show "Window unavailable" with the reason, never a guessed verdict.

## Workers and automation

- Outdoor crew tasks respect the same window as crops; a crew chip that is closed explains that lightning, not laziness, is the cause.
- Automation rules pause with the verdict and the cause; when the window reopens they resume in queue order, never silently out of order.
- A blocked order keeps its place and its reason visible; the player never has to guess why nothing ran.

## Accessibility and comfort

- Keyboard path: Morning Window -> cause row -> task chip -> queue -> replan, with focus order matching the visual order.
- The verdict is icon, shape and text; smoke and lightning rows are never distinguished by color alone.
- Units are always shown: smoke index as a plain index, lightning as a probability with its uncertainty.
- Reduced motion: the verdict changes with a static swap and a brief highlight instead of a flip animation.
- Plain copy: "work window", "smoke index" and "lightning probability" are explained on first use.

- The Morning Window card, cause rows and queue fit 360 px in one column with no horizontal overflow, and task chips stay 44 px targets.
- Axe serious/critical clean on the Crop desk with the schedule dialog open; the verdict pill's accessible name is its visible word plus both cause states, and the queue chips announce their block reason in text.

## Player mental model and learnability

- **Prerequisites:** Smoke and lightning are different hazards - one hurts air quality and spray, the other hurts people and equipment.
- **Likely misconception:** "If it is not raining we can work." The window card exists to show that a dry day can still be closed, and exactly which cause closed it.
- **First success:** a blocked job rescheduled into the next open window and settled there.
- **Teaching order:** verdict -> causes -> allowed tasks -> night advance -> replan.
- **Safe practice:** a practice day with a mild restriction, so the student sees a block without losing a real harvest.

## Usability risks

- **The verdict is read as permanent** - prevention: the card shows the closing estimate and tomorrow's band; recovery: an alert when the window changes.
- **Smoke is confused with dust or fog** - prevention: the cause row names the smoke index and its threshold; recovery: the tooltip explains the source.
- **A lost day is blamed on the game** - prevention: the block card names the cause and the hours lost; recovery: the season ledger shows the pattern.
- **Tomorrow's estimate is trusted as certain** - prevention: estimate styling and a "may change" note; recovery: the morning verdict is the settled one.

- **A crew option disabled with no visible reason** - prevention: busy and off-shift crew stay in the picker grouped with the reason and the default skips them; recovery: the next window's crew is offered.
- **A closing time estimate dressed as settled** - prevention: the closing time carries an estimate tag and the band; recovery: the alert at the real close and the block card's next window.

## Emotional experience and pacing

- **Before:** a morning ritual - curiosity about what the day allows.
- **During:** the tension of a short window and a harvest that may not finish.
- **After:** satisfaction when the work lands before the window closes, or calm acceptance when the cause is clear.
- **Peak and ending:** the peak is the harvest settling as lightning closes in; the ending is the season ledger of hours. Remove helplessness - a closed window always has a next step.

## Juice and feedback moments

- **Dawn verdict flips** (level 2): the pill changes with a short settle and the cause rows update; reduced motion: static swap; sound: a soft morning chime, opt-in.
- **A job settles inside the window** (level 3): the order chip completes and the queue advances before the closing countdown; reduced motion: final chip state; sound: one satisfying completion, opt-in.
- **Lightning alert** (level 2): a calm amber card with the cause and the affected jobs; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How far ahead should the window forecast go before it stops being trustworthy?
- Should smoke and lightning stay one verdict or become two separate gates the player reconciles?
- How much crew-safety detail do students need before the window feels real rather than abstract?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The window verdict names both causes before any job is dispatched.
- [ ] A blocked order shows its reason and the next open window.
- [ ] A rescheduled order settles when the window reopens.
- [ ] Night advance updates the window and its alerts.
- [ ] Tomorrow's window is shown as an estimate with uncertainty, never a fixed verdict.

- [ ] A dispatched job ends in an in-dialog receipt with the window used, the hours consumed and any block with its cause.
- [ ] Queue > Add uses job, field and crew pickers with readable labels and shows the chosen window read-only; no id is typed.
- [ ] A busy or off-shift crew member is a disabled option grouped with its reason, and the default skips them.
- [ ] The window's closing time carries an estimate tag everywhere it is shown.
- [ ] The Morning Window card at 360 px has no horizontal overflow, the schedule dialog is axe serious/critical clean, and the verdict pill's accessible name includes both cause states.
- [ ] A test names the behaviour: a rescheduled order settles when the window reopens.

## Core dependencies (out of scope)

- Work-window computation from weather flags, the smoke and lightning drivers, and the per-day cache are engine-owned; the UI displays the verdict.
- Work-order gating and the set of operations a window can close are engine rules; the UI names them and never widens them.
- Alerts and the night advance come from the engine's window state; the UI does not invent a forecast.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
