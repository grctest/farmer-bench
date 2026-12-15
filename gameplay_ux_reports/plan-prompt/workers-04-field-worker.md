# Field worker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-04-field-worker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a field hand can be hired, ramped and tasked, and the engine already prices onboarding, vague instructions and long days, but the work-order wizard cannot capture an instruction, the preview hides the ramp multiplier and fatigue afterwards, and a soil sample has no visible home while the lab waits.

## What the prompt asks for

- Hire, afford and keep field hands whose skills match the work on the fields, with the market candidate readable before paying.
- Turn crop work into visible field progress: scouted, sampled, watered, harvested-support fields rather than paperwork.
- Make the true cost of a new hand legible: the first-weeks ramp, long-day fatigue and overtime.
- Teach patience: a soil test is a one-to-three-day investment and its result arrives with a recommendation.
- Keep every assignment recoverable when a hand is tired, hurt, absent or gone.
- Provide crew cards, a worker drawer, field detail with a pending soil chip, a four-lane task board, a work-order dialog with a live preview, a soil lab tab and a field-hand empty state.
- Never hide a soil test's expected return day behind Confirm, and never present a result as instant.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire a field hand with matching skill | partial | partial | no | `hireRole` offers `Field hand` (`src/_astro/src/game/action-fields.ts:159-165`) with skill, candidate slot and wage inputs (`:633-648`); the seeded market read `get_hire_market` is registered (`src/farmbench/tools/registry/labor.ts:896-960`) but no dashboard component consumes it |
| Onboarding ramp visible | partial | partial | no | 14-day constant and note builder (`src/_astro/src/game/crew-plan.ts:25, 262-302`), `rampDaysRemaining` chip (`people-desk.tsx:430-432`), roster column (`:1666-1668`); hire copy says the ramp applies below skill 0.8 (`labor.ts:322`) |
| Vague instructions hinted and penalised | partial | partial | no | `VAGUE_HOURS_MULTIPLIER = 1.5` (`src/farmbench/engine/task-assignments.ts:203`), instruction audit plus `TASK_VAGUE` notice (`labor.ts:1437-1439`); the assign form has an optional `instruction` field (`action-fields.ts:365`) but the wizard only prints a sentence (`worker-task-wizard.tsx:144-146`) and has no input |
| Preview: hours breakdown, wage, fatigue after, field outcome | partial | partial | no | Base-wage estimate (`src/_astro/src/game/worker-plan.ts:78-104`) rendered as a ticket (`worker-task-wizard.tsx:104-139`); ramp factor, overtime premium and `fatigue 42 -> 57` are computed in the engine plan (`task-assignments.ts:1040-1105`) and never surfaced |
| Soil test pending with expected day | partial | partial | no | `SoilTestRecord` carries `sampledAt`, `availableAt` and `turnaroundBusinessDays` (`src/farmbench/engine/soil-test.ts:155-175`), drawn 25/60/15 (`:315-330`); tool text promises results in 1-3 business days (`src/farmbench/tools/registry/field-work.ts:1032-1037`); no field chip or pending card renders it |
| Read soil results with a recommendation | partial | partial | no | `get_soil_report` returns history and completed results (`src/farmbench/tools/registry/observe.ts:904-909`); nutrient and pH rows appear on the crop desk (`src/_astro/src/components/game/crop-desk.tsx:918-953`); no inbox recommendation flow |
| Task board Queued / Today / Waiting on results / Done | partial | partial | no | Four delegation lanes exist as Queued / Assigned / In review / Done (`src/_astro/src/game/crew-plan.ts:321-372`) drawn at `people-desk.tsx:1265-1423`; no Today lane and no waiting-on-results lane for lab samples |
| Field detail with pending soil chip and recent work | partial | partial | no | Field environment board shows soil water, ponding, drainage and spray stop (`field-desk.tsx:1192-1250`); the field record detail lists raw fields (`:1400-1409`); no pending chip, no field work log |
| Work-order dialog with hand compare | partial | partial | no | One hand at a time with a fatigue gauge and skill line (`worker-task-wizard.tsx:164-232`); no side-by-side compare, no instruction field, no field outcome |
| Soil lab tab (in transit / at lab / ready) | no | no | no | No soil-test component exists under `src/_astro/src/components/game/`; the only read is the tool |
| Overtime and above-eight-hours fatigue warning | partial | partial | no | Warnings above 8 h and above the shift cap (`worker-plan.ts:84-99`), ring tick at 10 h (`crew-plan.ts:906-948`); the 1.5x overtime band (`src/farmbench/engine/labor-system.ts:117, 168-210`) is never priced in the preview |
| Rest or reassign a blocked assignment | partial | partial | no | `rest_worker` exists (`labor.ts:830-876`), coverage gaps name injury/fatigue (`crew-plan.ts:629-663`), absence hints list open tasks (`:474-509`) rendered at `people-desk.tsx:1851-1888`; the hint has no Reassign button |
| Empty state for field hands | partial | partial | no | `No workers are employed yet.` (`people-desk.tsx:520-521`); no field-hand invitation with a Hire button and no "or do it yourself" line |
| AI cockpit per hand-day job card | no | no | no | `AIScreen` is a job launcher with a log and timeline (`src/_astro/src/islands/AIScreen.tsx:1-120`); no crew, hours or soil queue is projected into it |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The lab wait is invisible.** `availableAt` and `turnaroundBusinessDays` are stored on the record (`soil-test.ts:155-175`) but neither `TurnContext` nor any screen shows a pending sample, its expected day, or its result when it lands; the field card never says `Soil test pending (day 2 of 3)`.
- **No inbox recommendation.** When a result is ready there is no entry with the nutrient reading and a next-action button, so patience has no payoff moment.
- **The wizard cannot capture an instruction.** It has chore, worker and hours steps only (`worker-task-wizard.tsx:90-94`); the instruction field lives only in the Manual form (`action-fields.ts:365`), so the vague-brief lesson arrives after the penalty.
- **The preview understates the cost.** It shows base wage only, not `6 h base x 1.25 onboarding = 7.5 h`, not the overtime premium, and not fatigue after the chore (`worker-plan.ts:78-104`).
- **No hand compare.** A single-select list with a gauge is not a side-by-side of skill, fatigue, ramp and wage (`worker-task-wizard.tsx:164-232`).
- **No waiting-on-results lane.** The delegation board tracks tasks, not samples (`crew-plan.ts:321-372`).
- **No action on a blocked row.** The reassignment hint is text without a button (`people-desk.tsx:1851-1888`).
- **Notice codes have no player text.** `TASK_VAGUE` and `TASK_NO_SHOW` are emitted (`labor.ts:1437-1439`) but `CODE_TEXT` has no entries for them (`src/_astro/src/game/language.ts:3-30`).

## Proposed UX

- **Crew panel -> Field hands:** cards with name, skill, `¢/h`, a day ring with hours, a fatigue meter plus its number, `Day 6 of 14 onboarding · 1.25x hours` and a status chip (`available`, `working`, `tired`, `injured`, `off today`).
- **Worker drawer:** skills, a plain-language ramp line (`New hands take longer for 14 days; the multiplier shrinks as they learn`), recent work log, pending assignments and `Train` / `Schedule` buttons.
- **Hire step:** read the seeded market row (candidate, skill, posted wage band) before committing, and show `$50 hiring cost` with the ramp consequence on the confirm.
- **Work-order dialog:** task picker; a hand compare table (skill, fatigue, ramp, wage); an instruction field with a clarity hint (`A clear brief names the field, the job and what to check`) and a live `vague` badge; an hours stepper bounded by the shift cap; a preview block with `hours breakdown`, wage, overtime line, `fatigue before -> after` and the field outcome; one `Confirm`.
- **Receipt after Confirm:** hand, breakdown, cost, expected outcome, then `Assign another` and `Done`; the journal line duplicates it.
- **Soil test flow:** field card `Sample soil` -> pending chip `Results in 1-3 days · expected day 12` -> Soil lab tab with `in transit`, `at lab`, `ready` -> inbox entry `Soil test ready: River Bottom - pH 6.4, P 18 ppm` with `Read report`, `Fertilize`, `Irrigate`.
- **Task board:** add `Today` and `Waiting on results` lanes; a sample sits in waiting with its expected day and moves to Done when its inbox entry opens.
- **Blocked assignment card:** `No hand showed up for scouting - the task stayed queued` with `Reassign` and `Hire`.
- **Primary flow:** a field card says `Needs scouting` -> compare hands -> write a brief and watch the estimate fall from 9 h to 6 h -> confirm -> journal line posts -> a sample waits two days -> the inbox result opens the recommendation.
- **Empty state:** `No field hands yet. Hire your first hand in the Shop, or keep doing the work yourself.` with a Hire button.

## Data and server needs

- Project pending soil tests from `field.soilTests` with `availableAt`, `turnaroundBusinessDays` and sampling mode into `TurnContext`, and emit an inbox notice when `availableAt` passes (`soil-test.ts:155-175`; `src/_elysia/app/src/sessions/observation.ts`).
- Publish the onboarding multiplier and days remaining on the worker row; `rampDaysRemaining` already exists (`src/farmbench/engine/observe-alerts.ts:4360`).
- Add a fatigue-after estimate using the engine's own `fatigueGainForHours` (`src/farmbench/engine/labor.ts:163`) and the overtime band from `OWNER_OPERATOR_BANDS` (`labor-system.ts:31`), not a client guess.
- Expose the instruction-quality result (`vagueReasons`) from the same planner `assign_task` uses (`task-assignments.ts:1000-1030`).
- Add the waiting-on-results lane from soil-test records in the task queue projection (`crew-plan.ts:375-434`).
- Add `CODE_TEXT` entries for `TASK_VAGUE`, `TASK_NO_SHOW` and `OPERATOR_EXHAUSTED` (`language.ts:3-30`).

## Accessibility

- Keyboard path Crew -> hand -> action; Enter confirms, Esc cancels and focus returns to the trigger in the wizard (`ChoreWizard` shell).
- Fatigue and ramp meters always carry a text value and an icon; colour is never the only signal (`MetricGauge` labels already do this).
- Units spelled out: `h`, `¢/h`, `bu/acre`, `ppm`, `fatigue points`; money uses thousands separators (`money`).
- Reduced motion stops meter animation; changes are announced politely.
- Plan-queue rows keep large targets, and tables reflow into cards on narrow screens.
- `Onboarding` is explained inline as `new hands take longer for their first 14 days`.

## Player mental model and learnability

- **Prerequisites:** the student can open a field card, read a task and hire from the Shop.
- **Likely misconception:** a new hand works at full speed, and a short note is enough. The ramp multiplies hours for 14 days and a vague brief adds half again as much time (`task-assignments.ts:203, 1040-1055`).
- **First success:** hire a hand, assign scouting with a clear brief, and read the journal line with hours and findings.
- **Teaching order:** hiring and the ramp badge, assignment with the hours preview, instructions, the soil-test wait, then training.
- **Safe practice:** the first scouting task is cheap and reversible, and the first soil test sits on a field the student can afford to wait on.

## Usability risks

- **Writing a vague brief** - prevention: the instruction field shows a clarity hint and the preview carries the multiplier; recovery: edit the note before Confirm.
- **Expecting a soil test instantly** - prevention: the pending chip shows `Results in 1-3 days, expected day 12`; recovery: the Soil lab tab tracks status.
- **Assigning a tired hand** - prevention: the fatigue value and the `recovers 12 points overnight` note; recovery: `Assign someone else`.
- **Losing queued work on a no-show** - prevention: the blocked task stays on the board with its notice; recovery: `Reassign` from the card.
- **Trusting a preview that omits the ramp** - prevention: the preview uses the same factor as the engine; recovery: the journal line reconciles planned against actual hours.
- **A pending sample read as zero nutrients** - prevention: the nutrient panel says `Not sampled` or `Results pending (day 2 of 3)`; recovery: the chip opens the Soil lab tab.

## Emotional experience and pacing

- **Before:** optimism about the first hire.
- **During:** learning the rhythm of assign, wait, read.
- **After:** satisfaction at a full field log; patience during lab waits.
- **Peak and ending:** the first soil result arriving in the inbox is the peak; the evening handoff is the ending. Remove the feeling that the lab wait is a dead end.

## Juice and feedback moments

- **Soil test lands** (level 2): the inbox entry appears with the reading and the field chip clears; reduced motion: instant entry; sound: none.
- **Journal line posts** (level 1): the work line with hours and findings appears; reduced motion: same; sound: none.
- **Onboarding completes** (level 2): the ramp badge disappears from the hand card; reduced motion: instant removal; sound: none.

## Open questions

- Do students plan around a three-day lab wait, or forget the sample exists without a chip?
- Is the ramp multiplier legible as growth rather than a penalty?
- Should brief clarity be scored before the penalty, or only hinted?

## Acceptance criteria

- [ ] A student can hire a field hand and assign scouting without reading JSON or a tool name.
- [ ] The hours preview includes the onboarding multiplier before Confirm.
- [ ] A soil test stays visibly pending for up to three days with an expected day, then arrives in the inbox.
- [ ] Going over eight hours shows the fatigue consequence before commitment and recovers overnight.
- [ ] A blocked assignment names the reason and offers the next valid action.
- [ ] Injured or absent hands never silently drop queued work; it stays visible and reassignable.
- [ ] The hand picker shows disabled reasons, and hours are bounded by the shift cap with a unit and a default.
- [ ] The confirm block shows the hours breakdown, cost, `fatigue before -> after` and the outcome, and ends in a receipt.
- [ ] A pending soil test reads `Results pending (day N of M)`, never 0 nutrients.
- [ ] The dialog is axe clean, keyboard complete (Enter, Escape, focus return) and overflow-free at 360 px.
- [ ] A test names the behaviour: a vague brief adds the multiplier, a tired hand is blocked with reassignment, and a no-show keeps the task on the board.

## Core dependencies (out of scope)

- The exact lab turnaround draw, peak-season ramp extension, the field skill floor and the fatigue formula live in the engine; the UX displays and explains them (`soil-test.ts:315-330`; `labor.ts:163`).
- Off-duty life is intentionally not simulated; no housing, family or after-hours screens.
- Payroll penalties and workers' compensation math are engine-side; show totals and plain-language reasons only.
