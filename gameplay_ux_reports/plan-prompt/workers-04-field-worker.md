# Field worker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-04-field-worker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Field chores, per-field quick actions and a three-step worker-chore wizard exist, and the engine already binds soil sampling to a named hand, but there is no field-hand card, no pending soil-test or result surface, no task board, and no hours/fatigue-after preview.

## What the prompt asks for

- Hire, afford and keep field hands whose skills match field work, and make the wage and ramp cost legible before the hire.
- Turn crop work into visible field progress: a scouted field, a sampled field, a watered field, a harvested field.
- Show the true cost of a new hand: the 14-day onboarding multiplier, long-day fatigue and overtime.
- Teach patience: a soil test is a one-to-three-day investment, so a pending chip and a lab queue must be visible, never instant.
- Keep every assignment recoverable when a hand is tired, hurt, absent or gone: blocked work stays on screen and can be reassigned.
- Provide a field-hand crew card, a worker detail drawer, field detail chips, a Queued/Today/Waiting/Done task board, a work-order dialog with instructions, a soil lab tab and an empty state with a Hire button.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire and keep a field hand | partial | yes | no | `Hire a worker` is a Guided chore (`src/_astro/src/game/action-catalog.ts:425-430`) with the ramp hint (`src/_astro/src/game/hints.ts:26-27`); the hire role/skill/wage form and hire market exist only as tools (`src/farmbench/tools/registry/labor.ts:316-400`, `:896-950`) |
| Field-hand crew card with ramp, fatigue and status | partial | partial | no | `WorkforcePanel` lists role/id/skill/wage/fatigue/morale/certifications (`src/_astro/src/components/game/workforce-panel.tsx:60-128`); no hours, ramp badge or status chip. `crew-plan.ts:224-264` computes an onboarding note but it renders only in the People roster table (`people-desk.tsx:716-718`) |
| Field quick actions (scout, sample, irrigate, harvest) | yes | yes | no | Field selection surfaces catalog actions (`src/_astro/src/components/game/selected-entity.tsx:62-92`, `field-desk.tsx:402-427`); crop actions at `action-catalog.ts:105-188` |
| Assign field work to a specific hand | partial | partial | no | The chore wizard assigns `assign_task` chores only (`src/_astro/src/components/game/worker-task-wizard.tsx:29-69`); field operations take a free-text `operator` input, not a worker picker (`action-catalog.ts:1136-1150`) |
| Hours and wage preview with onboarding/vague multipliers | partial | partial | no | The wizard previews base wage with a disclaimer that the engine applies modifiers (`worker-task-wizard.tsx:88-115`, `worker-plan.ts:55-69`); `1.25` ramp and `1.5` vague multipliers are engine constants (`src/farmbench/engine/labour-ramp.ts:20`, `src/farmbench/engine/task-assignments.ts:203`) and never named |
| Soil test pending with expected return day | no | partial | no | `soil_test` exists as a field action (`action-catalog.ts:162-170`); the tool returns `availableAt`/`turnaroundBusinessDays` (`src/farmbench/tools/registry/field-work.ts:1345-1360`) but no observation projects pending tests (`src/farmbench/engine/observe-views.ts:2577` reads only the latest `availableAt` for grading) |
| Soil lab result and recommendation in the inbox | no | partial | no | `get_soil_report` returns history and completed results as a raw tool (`src/farmbench/tools/registry/observe.ts:901-906`); there is no recommendation card and no inbox entry when results become available (`src/farmbench/engine/soil-test.ts:440-448`) |
| Task board with Queued / Today / Waiting / Done | no | no | no | Only a flat queue table and a duties list exist (`src/_astro/src/components/game/people-desk.tsx:887-955`, `:783-805`); the Plan tray is a staged-action list, not worker work (`plan-tray.tsx:35-121`) |
| Reassign blocked work when a hand is tired, absent or gone | partial | partial | no | Coverage gaps and reassignment hints are read-only text (`people-desk.tsx:634-644`, `:957-994`; `crew-plan.ts:518-552`, `:355-394`); no reassign verb is wired |
| Train, schedule, rest | partial | yes | no | `train_worker` shortcut (`workforce-panel.tsx:12-17`), exam card (`people-desk.tsx:996-1041`); `set_worker_schedule` and `rest_worker` are tools only (`src/farmbench/tools/registry/labor.ts:830-880`, `:959-1000`) |
| AI crew job view | no | no | partial | The cockpit shows a raw log, a decision timeline and recent decisions (`src/_astro/src/islands/AIScreen.tsx:759-820`, `:951-992`); no crew job cards |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The field hand has no face.** The Crew card is a shared list item with no specialty, ramp countdown, hours today or available/working/tired chip; the engine publishes all of these on `crewReadiness` (`src/farmbench/engine/observe-views.ts:4054-4122`) but the workers projection drops them (`src/_elysia/app/src/sessions/observation.ts:1049-1064`).
- **Soil tests are invisible after submission.** The lab delay is real (`soil-test.ts:353-448`), yet no screen shows a pending sample, its expected day, or the result when it lands; the field record carries `soilTests` but the observation never projects them.
- **No instruction field in the guided flow.** The wizard mentions "vague instructions cost extra hours" (`worker-task-wizard.tsx:120-123`) but offers nowhere to write them, so the 1.5x penalty is unteachable and unavoidable.
- **No fatigue-after or hours breakdown.** The preview shows the current fatigue gauge (`worker-task-wizard.tsx:171-181`) but not `Fatigue 42 → 57`, and overtime is only a warning line (`worker-plan.ts:61`).
- **The task board does not exist.** The prompt's four columns have no equivalent; blocked or waiting work is buried in records.
- **Recovery is advisory.** Hints name an absent hand but cannot reassign, and the no-show consequence is not visible at all (`task-assignments.ts:439-449`).
- **Empty state is a dead end.** "No workers are employed yet" has no Hire button (`people-desk.tsx:653-656`, `workforce-panel.tsx:57-59`).

## Proposed UX

- **Crew card - Field hands section:** one compact card per hand with a `Field hand` specialty chip, `Day 6 of 14` ramp line, a fatigue meter with its number, `3.5 h today`, and a status chip (`Available`, `Working`, `Tired`, `Injured`, `Off today`). A single `Assign field work` button opens the work-order dialog; the rest of the roster stays one disclosure down.
- **Worker detail drawer:** skills, a plain-language ramp explanation (`New hands take longer for their first 14 days; the current penalty is +25% hours`), recent field log, open assignments, and `Train`, `Schedule` and `Rest` buttons.
- **Field detail - work strip:** up to three state-derived chips under the field header: `Needs scouting`, `Soil test pending - day 2 of 3, expected day 12`, `Irrigation shortfall 8 mm`. Each chip opens the matching action, and a fourth never stacks; overflow goes to the field drawer.
- **Work-order dialog (3 steps):** Task -> Hand -> Review. The hand step compares skill, fatigue, ramp and today's hours side by side. The review shows an itemized preview: `6 h base x 1.25 onboarding = 7.5 h`, wage, `Fatigue 42 -> 57`, and the field outcome (`Scouting reveals pest pressure`). One `Confirm` button.
- **Instructions with a clarity hint:** a short note field with a live `Clear` / `Add a target and a stop rule` hint; the preview updates between the vague and specific hour totals.
- **Soil lab tab:** inside the field drawer, samples grouped `In transit`, `At the lab`, `Ready` with sampled day, expected day and a recommendation once ready (`Nitrate-N 18 kg/ha - hold nitrogen, re-test after rain`). The inbox gets one matching card when a result lands.
- **Task board - in the People desk:** four columns, `Queued`, `Today`, `Waiting on results`, `Done`. Each card shows field, task, hand and hours; a blocked card states the reason and offers `Reassign` and `Hire`.
- **Empty state:** `No field hands yet. Hire your first hand in the Shop, or keep doing the work yourself.` with `Hire` and `Browse chores` buttons.
- **Primary flow:** the field card shows `Needs scouting` -> the dialog opens pre-targeted -> the player picks Ana, sees 7.5 h and `Fatigue 42 -> 57` -> confirms -> a journal line posts and the board card moves to Today -> the soil chip counts down in the lab tab -> the result card arrives in the inbox with one recommended follow-up.

## Data and server needs

- Extend the workers projection in `src/_elysia/app/src/sessions/observation.ts:1049-1064` with `specialty`, `rampDaysRemaining`, `hoursUsedToday`, `shiftHours`, `payAccruedCents`, `noShowProb`, `dutyStatus` and `nightWorkExposure` from `crewReadiness` (`observe-views.ts:4054-4122`).
- Project per-field pending soil tests: `id`, `sampledAt`, `availableAt`, `turnaroundBusinessDays`, `resultsAvailable`, and the latest completed analytes plus recommendation from `src/farmbench/engine/soil-test.ts:353-470`.
- Type `readiness` in `src/_elysia/app/src/protocol.ts:955` instead of `unknown`, and add a typed `taskAssignments` view so the board does not parse free-form records.
- Expose `wagesPayableCents`, `payrollDueDay` and per-worker accrued pay (`src/farmbench/engine/labor.ts:134-147`) in `TurnContext` (`protocol.ts:1191-1219`).
- Return the engine's assignment envelope (`effectiveHours`, `rampDaysRemaining`, `instructionQuality`, `vagueReasons`, `attendance`) as typed preview data from `assign_task` (`task-assignments.ts:852-1122`).
- Add a reassign route that rebinds an open task to another employed hand, reusing `assign_task` validation; no new engine rule is needed.

## Accessibility

- Full keyboard path Crew -> hand -> action; Enter confirms, Esc closes, focus is trapped in the work-order dialog and returns to the trigger (`useFocusTrap` is already used in `action-dialog.tsx:64`).
- Ramp and fatigue meters always carry a text value and an icon; colour is never the only signal.
- Units are spelled out: `h`, `$/hour`, `bu/acre`, `fatigue points`; money uses thousands separators.
- Reduced motion stops meter animation; the pending soil chip and board moves are announced in a polite live region.
- Board cards and lab rows have large targets, and the board reflows to a vertical list on narrow screens.
- `Onboarding` is explained inline as `new hands take longer for their first 14 days`, with the multiplier shown as a number.

## Player mental model and learnability

- **Prerequisites:** the student can open a field card, read a task and hire from the Shop.
- **Likely misconception:** a new hand works at full speed. New hands carry a 1.25x hours multiplier for 14 days, and vague instructions add another 1.5x.
- **First success:** hire a hand, assign scouting with clear instructions, and read the journal line with hours and findings.
- **Teaching order:** hiring and the ramp badge, assignment with the hours preview, instructions, the soil-test wait, then training.
- **Safe practice:** the first scouting objective is cheap and reversible, and the first soil test is on a field the student can afford to wait on.

## Usability risks

- **Writing vague instructions** - prevention: the clarity hint marks `no target` and `no stop rule`, and the preview shows the 1.5x hours; recovery: edit the note before confirming.
- **Expecting a soil test instantly** - prevention: the pending chip says `Results in 1-3 days, expected day 12`; recovery: the lab tab tracks `At the lab` with the same day.
- **Assigning a tired hand** - prevention: the hand row shows fatigue, today's hours and the `recover 12 points overnight` note; recovery: `Assign someone else` keeps the task and the instructions.
- **Losing queued work on a no-show** - prevention: the board card stays `Waiting` with `No hand showed up`; recovery: `Reassign` from the card.
- **Mistaking the wage estimate for the settled bill** - prevention: the preview is labeled `Estimate - the engine settles skill, fatigue and overtime`; recovery: the journal line and payroll board show the settled amount.

## Emotional experience and pacing

- **Before:** optimism about the first hire and a field full of small chores.
- **During:** learning the rhythm of assign, wait, read, with each field chip changing state.
- **After:** satisfaction at a full field log; patience during lab waits.
- **Peak and ending:** the first soil result arriving in the inbox is the peak; the evening handoff of open and blocked cards is the ending. Remove the feeling that the lab wait is a dead end.

## Juice and feedback moments

- **Soil test lands** (level 2): the inbox card rises with the reading and the field chip clears; reduced motion: instant card; sound: none.
- **Journal line posts** (level 1): the work line with hours and findings appears; reduced motion: same; sound: none.
- **Onboarding completes** (level 2): the ramp badge disappears from the hand card and the detail drawer says `Fully ramped`; reduced motion: instant removal; sound: none.

## Open questions

- Do students plan around a three-day lab wait, or do they forget the sample exists?
- Is the onboarding multiplier legible as growth rather than a penalty when it is shown as `+25% hours`?
- Should instruction clarity be scored before commit, or only hinted?

## Acceptance criteria

- [ ] A student can hire a field hand and assign scouting without reading JSON or a tool name.
- [ ] The hours preview includes the onboarding multiplier and the vague-instruction multiplier before the player confirms.
- [ ] A soil test stays visibly pending for up to three days with an expected day, then arrives in the inbox with a recommendation.
- [ ] Going over eight hours shows the fatigue consequence before commitment and recovers overnight.
- [ ] A blocked assignment names the reason and offers the next valid action, including one-click reassignment.
- [ ] Injured or absent hands never silently drop queued work; it stays visible and reassignable.
- [ ] The result is visible in the journal/inbox and inspectable.

## Core dependencies (out of scope)

- The exact lab latency draw, ramp extension in peak seasons, the field skill floor and the fatigue formula live in the engine; the UX displays and explains them without recomputing.
- Off-duty life is intentionally not simulated; no housing, family or after-hours screens.
- Payroll penalties and workers' compensation math are engine-side; show totals and plain-language reasons only.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - **The field hand has no face.** The Crew card is a shared list item with no specialty, ramp countdown, hours today or available/working/tired chip; the engine publishes all of these on `crewReadiness` (`src/farmbench/engine/observe-views.ts:4054-4122`) but the workers projection drops them (`src/_elysia/app/src/sessions/observation.ts:1049-1064`). - still open
  - **Soil tests are invisible after submission.** The lab delay is real (`soil-test.ts:353-448`), yet no screen shows a pending sample, its expected day, or the result when it lands; the field record carries `soilTests` but the observation never projects them. - still open
  - **No instruction field in the guided flow.** The wizard mentions "vague instructions cost extra hours" (`worker-task-wizard.tsx:120-123`) but offers nowhere to write them, so the 1.5x penalty is unteachable and unavoidable. - still open
  - **No fatigue-after or hours breakdown.** The preview shows the current fatigue gauge (`worker-task-wizard.tsx:171-181`) but not `Fatigue 42 → 57`, and overtime is only a warning line (`worker-plan.ts:61`). - still open
  - **The task board does not exist.** The prompt's four columns have no equivalent; blocked or waiting work is buried in records. - still open
  - **Recovery is advisory.** Hints name an absent hand but cannot reassign, and the no-show consequence is not visible at all (`task-assignments.ts:439-449`). - still open
  - **Empty state is a dead end.** "No workers are employed yet" has no Hire button (`people-desk.tsx:653-656`, `workforce-panel.tsx:57-59`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
