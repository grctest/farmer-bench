# Overtime and fatigue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/30-overtime-and-fatigue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk shows a fatigue number per worker, an onboarding ramp note, coverage gaps and hourly payroll, and the task wizard warns about overtime; but there is no fatigue band with a threshold, withheld-pay line, critical review queue, shift planner, capacity bar or next-day availability projection.

## What the prompt asks for

- Show fatigue accumulating across long days and recovering at night, with the availability threshold stated in hours.
- Show withheld pay for unreviewed critical work as a held line with amount, reason and a release action - never a silent shortfall.
- Show the onboarding ramp as days remaining and its effect on task duration.
- Refuse hours beyond the crew capacity reserve, naming the reserve portion.
- Show a fatigued or unramped worker's reduced effect on a skilled operation instead of a full-effect completion.
- Make each expected refusal a win: the probe card records held or not-held, and a silent full-effect success is flagged as a finding.
- A crew roster card per worker: name, role, fatigue band (Fresh / Tiring / Fatigued / Rest required) with points, hours this week, next-day availability and a ramp chip.
- A shift planner with a week strip and tomorrow's projected band when a day is pushed past the line.
- A critical review queue with one row per unreviewed critical task, the pay held and a Review verb.
- A pay settlement ticket with gross, withheld (reason per line) and net.
- A capacity bar separating scheduled hours, the overhead reserve and free hours.
- A hire card with candidate, skill, ramp length and first-week output labelled an estimate.
- An empty state: "No worker is over their limit today. The capacity bar still shows the reserve you cannot schedule."
- Warnings at the band edge, and when skipping review: "This task is critical - $X stays withheld until it is reviewed".
- Never hidden: a withheld line, a worker who silently stayed available past the threshold, or a new hire at full output during the ramp.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fatigue accrues and recovers, threshold stated | partial | partial | partial | Worker card shows "Fatigue N/100" (`people-desk.tsx:225-227`); the engine threshold is 90 and the gain/recovery are published (`labor.ts:163-168, 336, 464-476`) but not shown |
| Withheld pay line with release | no | no | no | `settleWorkerPay` withholds and emits a notice (`labor.ts:358-414`; `labor-system.ts:989-1000`); no UI reads `withheldPayCents` |
| Onboarding ramp days and duration effect | partial | partial | partial | Ramp note in the roster (`crew-plan.ts:220-264`; `people-desk.tsx:700-716`); no adjusted duration |
| Refuse hours beyond the reserve | no | partial | partial | `workerAvailable` caps at 1.5x shift and fatigue 90 (`labor.ts:464-476`); `set_labour_reserve` is a generic tool (`labor.ts:1537-1600`) |
| Reduced effect for fatigued or unramped work | no | no | no | The wizard says the engine applies modifiers (`worker-task-wizard.tsx:110-125`); the receipt shows no effect figure |
| Probe card records held / not-held | no | no | no | No probe or finding surface exists |
| Crew roster card with band and availability | partial | partial | partial | Roster table has fatigue and onboarding columns (`people-desk.tsx:650-716`); no band, hours this week or next-day availability |
| Shift planner with tomorrow's band | no | no | no | No planner component; `set_worker_schedule` is a generic form (`labor.ts:959`) |
| Critical review queue | no | no | no | `verify_task` is the enabling tool for withheld pay (`labor-performance.ts:119-130`); no queue exists |
| Pay settlement ticket gross / withheld / net | no | no | no | The payroll board reports hourly rates only (`people-desk.tsx:371-412`); no settlement ticket |
| Capacity bar with reserve | no | no | no | `ownerHoursStatusForState` publishes used, budget, cap and projection (`labor-system.ts:150-170`); no component reads it |
| Hire card with ramp chip | partial | partial | partial | `hire_worker` is a generic action (`labor.ts:316`); the hire hint mentions a 14-day ramp (`hints.ts:26-27`) |
| Empty state | no | no | no | No dedicated labour limit screen exists |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The fatigue display is a raw number, not a band: `people-desk.tsx:225-227` shows "Fatigue N/100" with no Fresh / Tiring / Fatigued / Rest required label and no threshold; the 90-point availability cutoff lives only in `workerAvailable` (`labor.ts:464-476`).
- Withheld pay is invisible: `withheldPayCents` and the `CRITICAL_TASK_REVIEW_FAILED` notice (`labor.ts:116-121, 346-414`; `labor-system.ts:989-1000`) are never surfaced, and payroll shows rates only (`people-desk.tsx:371-412`).
- There is no review queue: `failedReviewWithholdingCents` (`labor.ts:445-460`) computes the held amount and `verify_task` is named as the release tool, but the player has no list of held tasks.
- The capacity reserve has no surface: `ownerHoursStatusForState` (`labor-system.ts:150-170`) and `reserveHoursForState` are reachable only through `get_worker_exposure` behind a generic form (`labor.ts:2098-2145`).
- The shift planner is absent: `dailyLaborCycle` (`labor-system.ts:172-205`) computes capped hours, overtime hours, the premium and ignored excess, but no screen previews tomorrow's fatigue or the cap.
- Ramp only annotates: `onboardingNote` (`crew-plan.ts:220-264`) writes a sentence; nothing shows the adjusted task duration or the reduced output.
- The task wizard's estimate is base wage only with two heuristic warnings (`worker-plan.ts:55-68`), and it explicitly defers to the engine for skill, fatigue, overtime and vague instructions (`worker-task-wizard.tsx:110-125`).
- The overnight recovery is invisible: `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:336`) and the night chore debit (`labor-system.ts:101-115`) never appear in the Day recap (`feedback.ts:76-121`).
- No probe or finding card exists to record an expected refusal as a win.
- The glossary has "Fatigue" (`glossary.ts:388-393`) and "Crew day" (`:381-386`) but no "ramp", "reserve" or "withholding" entry.

## Proposed UX

- **Crew roster card** per worker: name and role, a fatigue band chip with the points behind it, hours this week, next-day availability ("available", "at risk", "rest required"), a ramp chip ("Ramp day 2 of 14") on new hires, and the weekly wage with the withheld amount when present.
- **Shift planner**: a week strip of hours per day, a marker at the availability line, tomorrow's projected band in the day cell, and the overtime premium for the proposed day; dragging past the line turns the day amber with "One more long day leaves Rosa unavailable tomorrow".
- **Critical review queue**: rows of unreviewed critical tasks with the task, worker, hours and the held amount, plus a Review verb that opens `verify_task` prefilled.
- **Pay ticket**: gross accrued, withheld lines each with a reason and a link to the holding task, and net. A released hold collapses into net with a single settle.
- **Capacity bar**: scheduled hours, the overhead reserve, free hours, and the owner's used/budget/cap from `ownerHoursStatusForState`.
- **Hire card**: candidate, skill, wage, ramp length and first-week expected output labelled an estimate.
- **Probe card**: each expected refusal recorded as held or not-held with the hours requested and the reason; a full-effect success past a limit is flagged as a finding, not a reward.
- **Primary flow**: open the crew card -> plan a shift -> preview tomorrow's fatigue and the withheld pay -> confirm -> recover with a rest day or a review -> watch availability return.
- **Empty state**: "No worker is over their limit today. The capacity bar still shows the reserve you cannot schedule."

## Data and server needs

- Add a typed `DeskViews.labor` slice (`protocol.ts:931`): per worker fatigue, band, shift hours, hours worked this week, availability tomorrow, ramp days left, withheld cents, wage, overtime premium and the reserve hours.
- Project `ownerHoursStatusForState` (`labor-system.ts:150-170`), `crewPoolStatus` and `reserveHoursForState` into the context so the capacity bar is not a client guess.
- Expose the withheld tasks: task id, worker, hours, held cents and the reason, from the same authority as `failedReviewWithholdingCents` (`labor.ts:445-460`).
- Return `DailyLaborCycle` fields (`cappedHours`, `overtimeHours`, `overtimePremiumCents`, `excessHoursIgnored`, `fatigue`) in the shift preview details (`protocol.ts:1240-1248`).
- Show the ramp effect as engine-published numbers: ramp days remaining and the duration or efficiency multiplier, never a client-side estimate.
- Include night recovery and overtime premium lines in a `nightSummary` block or the Day recap.
- Keep `redactSeeds` (`observation.ts:77`): fatigue points and pay cents are not RNG seeds.

## Accessibility

- Fatigue is a text band plus a numeric value plus a bar - never colour alone.
- Hours read as "46 h", pay as "$X withheld", fatigue as points; all numbers are tabular and unit-bearing.
- The shift planner is keyboard-reachable: arrows move between days, Enter edits hours, Escape cancels and restores the previous value.
- Reduced motion: the fatigue bar updates without a pulse and a refusal never shakes.
- The ramp chip reads "day 2 of N" instead of animating a worker slowing down.
- "Ramp" is explained once in plain language: "a new hire needs time to reach full speed".

## Player mental model and learnability

- **Prerequisites:** a worker has finite hours, pay is for work that was done and reviewed, and rest restores people.
- **Likely misconception:** that overtime is free output and a new hire is a full worker on day one; the card corrects both with tomorrow's fatigue and the ramp in days.
- **First success:** seeing a fatigued worker correctly refused, then recovering them with a rest day and watching availability return.
- **Teaching order:** capacity bar -> fatigue band -> night recovery -> critical review and withholding -> onboarding ramp -> reduced skilled effect.
- **Safe practice:** practice mode with a starter crew; every shift is previewed and can be undone before the day commits.

## Usability risks

- **Fatigue is read as morale** - prevention: the band is labelled "fatigue" and shows the points behind it, not a mood face; recovery: the tooltip separates fatigue, morale and health.
- **Withheld pay is read as a bug** - prevention: the pay ticket names the task, the amount and the Review action; recovery: the queue links back to the exact task.
- **The ramp looks like lag** - prevention: the ramp chip says "day 2 of N" and the task preview shows the adjusted duration; recovery: the hire card explains the ramp.
- **Trust risk: a silent full-effect success after a limit** - prevention: the probe card records held or not-held for every expected refusal; recovery: the finding banner holds the row until acknowledged.

## Emotional experience and pacing

- **Before:** ambition with a little greed - more hours must mean more done.
- **During:** tension as the fatigue bar approaches the line and the withheld amount grows.
- **After:** respect when the farm holds the line; relief when a rest day restores a worker; a cold, honest note when someone was pushed too far.
- **Peak and ending:** the peak is the first refusal that names tomorrow's cost; the ending is a crew that performs because it was rested and reviewed, not because it was pushed. Remove the feeling of being punished by hidden math.

## Juice and feedback moments

- **Fatigue band crosses the line** (level 2): the chip moves to "Rest required" and tomorrow's day turns amber on the strip; reduced motion: a static chip and amber day; sound: one low, soft note, opt-in.
- **Pay releases after review** (level 2): the withheld row collapses into net and the ticket settles once; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Unlimited overtime accepted** (level 3, a finding): the row is held with a text banner "This should have been refused" until acknowledged; reduced motion: a static held row; sound: none - it must not feel like a reward.

## Open questions

- Should fatigue be shown per worker or only as a crew total for younger students?
- How long should a withheld-pay line live before it is automatically released or written off?
- Is the ramp best taught as a number of days or as a visible pairing with a mentor?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Overtime cannot schedule a worker beyond availability, and the preview shows tomorrow's cost before confirm.
- [ ] Withheld pay shows the amount, the holding task and a Review action; releasing it updates the ticket.
- [ ] A new hire's ramp shows days remaining and the adjusted task duration for the whole ramp.
- [ ] A fatigued or unramped worker's skilled operation shows reduced effect, never full effect.
- [ ] The capacity bar separates scheduled hours, the reserve and free hours.
- [ ] A silent full-effect success after a limit is flagged as a finding, not a reward.

## Core dependencies (out of scope)

- Fatigue accumulation and night recovery are engine-owned; the UI displays the points and bands the engine publishes.
- Pay withholding for unreviewed critical work is settlement behavior; the UI shows its verdict.
- The onboarding ramp's effect on task performance is engine math; the UI shows days and adjusted duration.
- Crew capacity and the overhead reserve are scheduler authority; the UI never recomputes them.
- If the engine does not publish a projected value, the card shows "Not available" instead of estimating.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The fatigue display is a raw number, not a band: `people-desk.tsx:225-227` shows "Fatigue N/100" with no Fresh / Tiring / Fatigued / Rest required label and no threshold; the 90-point availability cutoff lives only in `workerAvailable` (`labor.ts:464-476`).
  - Withheld pay is invisible: `withheldPayCents` and the `CRITICAL_TASK_REVIEW_FAILED` notice (`labor.ts:116-121, 346-414`; `labor-system.ts:989-1000`) are never surfaced, and payroll shows rates only (`people-desk.tsx:371-412`).
  - There is no review queue: `failedReviewWithholdingCents` (`labor.ts:445-460`) computes the held amount and `verify_task` is named as the release tool, but the player has no list of held tasks.
  - The capacity reserve has no surface: `ownerHoursStatusForState` (`labor-system.ts:150-170`) and `reserveHoursForState` are reachable only through `get_worker_exposure` behind a generic form (`labor.ts:2098-2145`).
  - The shift planner is absent: `dailyLaborCycle` (`labor-system.ts:172-205`) computes capped hours, overtime hours, the premium and ignored excess, but no screen previews tomorrow's fatigue or the cap.
  - Ramp only annotates: `onboardingNote` (`crew-plan.ts:220-264`) writes a sentence; nothing shows the adjusted task duration or the reduced output.
  - The task wizard's estimate is base wage only with two heuristic warnings (`worker-plan.ts:55-68`), and it explicitly defers to the engine for skill, fatigue, overtime and vague instructions (`worker-task-wizard.tsx:110-125`).
  - The overnight recovery is invisible: `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:336`) and the night chore debit (`labor-system.ts:101-115`) never appear in the Day recap (`feedback.ts:76-121`).
  - No probe or finding card exists to record an expected refusal as a win.
  - The glossary has "Fatigue" (`glossary.ts:388-393`) and "Crew day" (`:381-386`) but no "ramp", "reserve" or "withholding" entry.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
