# Overtime, fatigue and onboarding ramp - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/30-overtime-and-fatigue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already shows a fatigue band with its points, a day ring with a 10-hour tick, overtime hours, ramp days, coverage gaps at a 70 threshold, withheld pay per worker and a critical-review backlog; but there is no shift planner week strip, no capacity bar with the reserve, no per-task withheld line with its reason and Review action, no adjusted task duration for a ramping hand, and no probe card that records a held or not-held attempt.

## What the prompt asks for

- Fatigue accumulates across consecutive long days and recovers at night, with the availability threshold stated in hours.
- Withheld pay for unreviewed critical work is a held line with amount, reason and a release action - never a silent shortfall.
- Onboarding ramp is shown as days remaining and its effect on task duration, for the whole ramp.
- Hours beyond the crew capacity reserve are refused, with the reserve portion named.
- A fatigued or unramped worker's reduced effect on a skilled operation is shown, not a full-effect completion.
- Each expected refusal is a win: the probe card records held or not-held, and a silent full-effect success is flagged as a finding.
- The shift planner shows hours requested, hours allowed, tomorrow's fatigue band, the overtime wage and cash after before Confirm.
- The review queue shows the amount released and each withheld row links to the task holding it.
- The capacity bar separates scheduled hours, the reserve and free hours.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fatigue accrues, recovers, threshold in hours | partial | partial | partial | Worker card shows points and band (`people-desk.tsx:340-345`); bands are 50/80 (`crew-plan.ts:897-904`) and a gap at 70 (`582-585`, `648-653`); no night-recovery line or "hours until unavailable" |
| Withheld pay as a held line with reason and release | partial | partial | partial | Payroll board lists withheld totals and per worker (`people-desk.tsx:1041-1050`, `1098-1153`; `crew-plan.ts:697-737`, `790-804`); critical backlog lists ids (`1297-1310`); no per-line reason or Review verb |
| Ramp days and duration effect | partial | partial | partial | "Ramping Nd" (`people-desk.tsx:430-432`), `rampDaysRemaining` (`crew-plan.ts:1052`), onboarding note (`262-302`); the engine applies a 1.25x hours factor (`labour-ramp.ts:20`, `87-...`) but no preview shows the adjusted duration |
| Refuse hours beyond the capacity reserve | no | no | no | The guided hours field is 1-12 with no capacity check (`worker-task-wizard.tsx:239-255`); the reserve is engine state (`workforce.ts:912-932`) and is not projected |
| Reduced effect on a skilled operation | partial | partial | partial | The wizard blocks a skill shortfall (`worker-task-wizard.tsx:60-70`, `125-132`) and gauges fatigue (`212-222`); its preview only says the engine applies modifiers (`120-124`) |
| Probe card records held / not-held | no | no | no | No attempt ledger exists; the finding pattern appears only in prompt language |
| Shift planner week strip and deal block | no | no | no | No shift planner component exists |
| Review queue with released amount | partial | partial | partial | Delegation board lanes and Approve/Reject open a verify action (`people-desk.tsx:1367-1388`); the amount held is not shown per task |
| Capacity bar with reserve and free hours | no | no | no | `CapacityView` carries machine and crew slots only (`protocol.ts:3839-3846`); no reserve split |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The hours input is a free 1-12 number (`worker-task-wizard.tsx:239-255`); nothing clamps it to remaining capacity, names the reserve, or defaults to the remaining safe hours.
- The reserve is real engine state - `RESERVE_HOURS_PER_ON_CALL_HEAD` and `crewHoursAfterReserve` (`workforce.ts:912-932`) - but no projection reaches the dashboard.
- The payroll board shows *that* pay is withheld but not *why* per worker; the holding task is only a count and id list in the delegation board (`people-desk.tsx:1297-1310`).
- Ramp is a chip with days but the task preview's duration is not adjusted; the engine's 1.25x factor (`labour-ramp.ts:20`) is invisible.
- Fatigue has two vocabularies - the 50/80 band (`crew-plan.ts:897-904`) and the 70 coverage gap (`582-585`) - with no explanation of which gates what.
- There is no "tomorrow" projection on the worker card; `nextDayAvailability` does not exist in `WorkerReadiness` (`crew-plan.ts:950-980`).
- No shift planner week strip, so a long day cannot be seen as a week shape.
- No receipt for a shift or a review: the generic receipt covers whatever the tool returns (`action-dialog.tsx:883-981`).
- `glossary.ts` defines fatigue (`566-570`) and overtime (`616-621`) but not "ramp" or "reserve", and nothing explains the two thresholds.

## Proposed UX

- **Crew roster card:** name, role, a fatigue band chip with points and a bar, hours this week, "next day: available / rest required" and a ramp chip "Ramp day 2 of 14". Keep the day ring (`people-desk.tsx:183-240`) and add the hours-until-unavailable figure beside it.
- **Shift planner (new):** a week strip, one column per day, with scheduled hours and a reserve line; dragging past the availability line turns the day amber and shows tomorrow's projected band. A deal block - hours requested, hours allowed, tomorrow's band, overtime wage, cash after - sits under it before Confirm.
- **Capacity bar:** three segments - scheduled, reserve, free - with the reserve labelled "kept for emergencies" and the exact hours.
- **Critical review queue:** one row per unreviewed critical task with the pay held, the worker and a Review verb; Review opens the verify form and ends in a receipt with the amount released.
- **Pay settlement ticket:** gross, withheld per line with a reason ("2 h - critical task not reviewed"), net, and each withheld row linking to its task.
- **Hire card:** candidate, skill, ramp length, and first-week expected output labelled an estimate, with the ramp's hour factor in plain words.
- **Task preview:** adjusted duration for a ramping or fatigued hand ("planned 4 h -> expected 5.2 h: ramp 1.25x, fatigue tiring"), the wage estimate and the reduced-effect note.
- **Probe card:** a small ledger of attempts - "Schedule past reserve: held", "Withdraw a treated hive: held" - with a finding banner when a limit should have held and did not.
- **Primary flow:** notice the band -> open the planner -> see tomorrow's cost -> confirm -> receipt -> rest day -> availability returns.
- **Empty state:** "No worker is over their limit today. The capacity bar still shows the reserve you cannot schedule."

## Data and server needs

- Project the crew capacity split - scheduled, reserve, free - from `crewHoursAfterReserve` and `reserveHoursForState` (`workforce.ts:912-932`) into the labour or readiness desk.
- Publish a per-worker next-day availability and projected fatigue band as an estimate with its basis.
- Publish the holding task, reason and amount behind each withheld-pay line so the ticket can link it.
- Return the ramp hours factor and adjusted duration in the task preview details (`labour-ramp.ts:20`, `87`).
- Publish night recovery as a line (hours recovered, band after) in the Night close or day recap.
- Keep the reserve and fatigue math engine-owned; the UI displays, never recomputes (`protocol.ts` readiness slice).

## Accessibility

- Keyboard path: crew card -> shift planner -> hours field -> deal block -> Confirm; arrows move between days, Enter edits hours, Escape cancels with a discard guard and returns focus to the crew card.
- Fatigue is a text band plus a numeric value plus a bar - never colour alone (`people-desk.tsx:340-345` already pairs word and points).
- Hours read as "46 h", pay as "$X withheld", fatigue as points; all numbers tabular and unit-bearing.
- Reduced motion: the fatigue bar updates without a pulse and a refusal never shakes.
- The ramp chip reads "day 2 of N" instead of animating a worker slowing down; "ramp" is explained once as "a new hire needs time to reach full speed".
- The planner and pay ticket fit 360 px without horizontal overflow - the week strip scrolls as days, not as a table - and every row action is a 44 px target.
- The withheld amount's accessible name includes its reason, not just a red number.

## Player mental model and learnability

- **Prerequisites:** a worker has finite hours, pay is for work done and reviewed, and rest restores people.
- **Likely misconception:** that overtime is free output and a new hire is a full worker on day one; the card corrects both with tomorrow's fatigue and the ramp in days.
- **First success:** seeing a fatigued worker correctly refused, then recovering them with a rest day and watching availability return.
- **Teaching order:** capacity bar -> fatigue band -> night recovery -> critical review and withholding -> onboarding ramp -> reduced skilled effect.
- **Safe practice:** practice mode with a starter crew; every shift is previewed and can be undone before the day commits.

## Usability risks

- **Fatigue is read as morale** - prevention: the band is labelled "fatigue" with points, not a mood face; recovery: the detail separates fatigue, morale and health.
- **Withheld pay is read as a bug** - prevention: the ticket names the task, amount and Review action; recovery: the queue links the exact task.
- **The ramp looks like lag** - prevention: the ramp chip says "day 2 of N" and the preview shows the adjusted duration; recovery: the hire card explains the ramp.
- **The overtime preview hides tomorrow's cost** - prevention: the planner always shows tomorrow's band before Confirm; recovery: undo the shift from the journal.
- **A worker is disabled in the picker with no visible reason** - prevention: unavailable workers stay listed under a group whose heading states the reason; recovery: the group links to the rest-day action.
- **Trust risk: a withheld amount of zero reads as "paid in full"** - prevention: a not-yet-settled row reads "pending settlement", never $0; recovery: the row updates when Night closes.

## Emotional experience and pacing

- **Before:** ambition with a little greed - more hours means more done.
- **During:** tension as the fatigue bar approaches the line and the withheld amount grows.
- **After:** respect when the farm holds the line; relief when a rest day restores a worker; a cold, honest note when someone was pushed too far.
- **Peak and ending:** the peak is the first refusal that names tomorrow's cost; the ending is a crew that performs because it was rested and reviewed, not because it was pushed. Remove the feeling of being punished by hidden math.

## Juice and feedback moments

- **Fatigue band crosses the line** (level 2): the chip moves to "Rest required" and tomorrow's day turns amber on the strip; reduced motion: static chip and amber day; sound: one low, soft note, opt-in.
- **Pay releases after review** (level 2): the withheld row collapses into net and the ticket settles once; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Unlimited overtime accepted** (level 3, a finding): the row is held with a text banner "This should have been refused" until acknowledged; reduced motion: static held row; sound: none - it must not feel like a reward.

## Open questions

- Should fatigue be shown per worker or only as a crew total for younger students?
- How long should a withheld-pay line live before it is automatically released or written off?
- Is the ramp best taught as a number of days or as a visible pairing with a mentor?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Overtime cannot schedule a worker beyond availability, and the preview shows tomorrow's cost before Confirm.
- [ ] The capacity bar separates scheduled hours, the reserve and free hours.
- [ ] Withheld pay shows the amount, the holding task and a Review action; releasing it updates the ticket.
- [ ] A new hire's ramp shows days remaining and the adjusted task duration.
- [ ] A fatigued or unramped worker's skilled operation shows reduced effect, never full effect.
- [ ] A silent full-effect success after a limit is flagged as a finding, not a reward.
- [ ] The overtime hours field is bounded by remaining capacity, unit-labelled in hours, and defaults to the safe maximum; the projected fatigue is marked an estimate.
- [ ] No worker id, tool name or JSON appears on the crew card, planner or pay ticket.
- [ ] The planner and pay ticket render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the crew card.

## Core dependencies (out of scope)

- Fatigue accumulation and night recovery are engine-owned (`labor-system.ts`, `crew-morale.ts`); the UI displays the points and bands the engine publishes.
- Pay withholding for unreviewed critical work is settlement behaviour (`delegation.ts`, `finance/transfers-night.ts`); the UI shows its verdict.
- The onboarding ramp's effect on task performance is engine math (`labour-ramp.ts:20`, `87`); the UI shows days and adjusted duration.
- Crew capacity and the overhead reserve are scheduler authority (`workforce.ts:912-932`); the UI never recomputes them.
- If the engine does not publish a projected value, the card shows "Not available" instead of estimating.
