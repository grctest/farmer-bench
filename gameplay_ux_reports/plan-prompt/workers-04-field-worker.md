# Field worker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-04-field-worker.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the hire and assign path works, the lab wait is missing.** The crew surfaces are solid: `workerChoices` carries skill, wage, fatigue, hours, flags (injured/ill/leave) and an `owner` bit (`src/_astro/src/game/worker-plan.ts:19-70`), `taskWageEstimate` warns on fatigue and overtime (`worker-plan.ts:79-105`), `onboardingNote` explains a 14-day ramp (`src/_astro/src/game/crew-plan.ts:259-303`), and `WorkerCard` shows ramping days, duty count and overdue duty ids (`src/_astro/src/components/game/people-desk.tsx:415-441`). `workerOptions` disables unavailable hands with a reason (`entity-options.ts:122-139`). But the soil-test loop the prompt makes central — a pending result with an expected return day, a Soil lab status tab, and an inbox reading that stays pending for 1-3 days — has no counterpart in the dashboard: no pending-test projection, no instructions field with a clarity hint, and no hours breakdown that shows the onboarding multiplier. The field hand can be hired; the patient "assign, wait, read" loop cannot be played.

## What the prompt asks for

- Hire, afford and keep field hands whose skills match the work on your fields.
- Turn crop work into visible field progress, not paperwork.
- Make the true cost of a new hand legible: slower first weeks, long-day fatigue, overtime.
- Teach patience: a soil test is a one-to-three-day investment in better decisions.
- Keep every assignment recoverable when a hand is tired, hurt, absent or gone.
- Guided Farm Crew card/panel, field quick actions, task board, plan queue, inbox soil-test results, journal.
- Manual workforce, field-work and payroll tools with schema forms for hiring, assigning, training, paying.
- AI crew job view with assignments, hours, onboarding progress, fatigue and pending soil-test queue.
- Work order dialog with availability-grouped hand picker, hours stepper bounded by shift cap, optional instructions note with clarity hint, live preview and one Confirm.
- Confirm block with hours breakdown including onboarding multiplier, wage cost, fatigue before → after and field outcome; receipt stage.
- Accessibility: full keyboard path, text meters, spelled-out units, polite live region, reflow, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew panel with field hands and onboarding badge | partial | yes | no | Worker cards with skill, wage, fatigue, ramp ("Ramping Nd") (`people-desk.tsx:291-441`); `onboardingNote` (`crew-plan.ts:259-303`) |
| Availability-grouped hand picker with reasons | partial | partial | no | `workerOptions` groups/disables with detail (`entity-options.ts:122-139`); wizard list is flat (`worker-task-wizard.tsx:176-232`) |
| Hours stepper bounded by shift cap, defaulted | partial | partial | no | `assign_task.hours` min 0 step 0.5 (`action-fields.ts:693-695`); wizard max 12 (`worker-task-wizard.tsx:245-247`) |
| Instructions field with clarity hint | no | no | no | Only a hint line "Vague instructions cost extra hours" (`worker-task-wizard.tsx:145-147`); no input |
| Hours breakdown incl. onboarding multiplier | no | no | no | Preview shows base wage only (`worker-task-wizard.tsx:107-120`); multiplier not projected |
| Fatigue before → after + field outcome preview | no | no | no | No such lines in wizard preview (`worker-task-wizard.tsx:105-140`) |
| Soil test pending with expected return day | no | no | no | No pending-test projection anywhere in `src/_astro/src` |
| Soil lab tab with in transit / at lab / ready | no | no | no | No soil-lab surface |
| Soil result in inbox with recommendation | no | no | no | Inbox is generic (`components/play/inbox-card.tsx`); no soil-specific card |
| Injured/absent hand keeps queued work visible | partial | partial | no | Flags shown (`workforce-panel.tsx:124-138`); `absenceHints` exists (`crew-plan.ts:474-511`) but not attached to a task card |
| Task board Queued/Today/Waiting/Done | partial | yes | no | Delegation board has four lanes (`people-desk.tsx:1264-1310`) but no "Waiting on results" lane |
| Receipt with breakdown, cost, fatigue, outcome | no | partial | no | Shared receipt stage unused (`game-flows.tsx:216,295`) |
| AI view of hand-days and pending soil queue | no | no | no | No such job view |

## Gaps

- **No soil-test loop.** There is no projection of a pending sample, no expected return day, no status tab and no inbox recommendation. The prompt's defining "lab answers when the lab answers" beat has no surface; `crew-plan.ts` has no soil-related export.
- **No instructions input.** The wizard tells the player vague instructions cost extra hours (`worker-task-wizard.tsx:145-147`) but provides no note field to write them, so the multiplier cannot be taught or avoided.
- **No onboarding multiplier in the preview.** `taskWageEstimate` computes `baseCents` only (`worker-plan.ts:83`); the "6 h base × 1.25 onboarding = 7.5 h" breakdown the prompt requires is absent, even though `onboardingNote` knows the ramp (`crew-plan.ts:259-303`).
- **No fatigue before → after or field outcome.** The preview is a base-wage ticket (`worker-task-wizard.tsx:107-120`) with warnings, not a decision block.
- **The hand picker is flat.** `worker-task-wizard.tsx:176-232` lists all workers with a fatigue gauge and flags but no group headers; `workerOptions` groups them for schema forms (`entity-options.ts:122-139`), so the two surfaces disagree.
- **Raw ids in the picker.** Chore ids at `worker-task-wizard.tsx:157` and worker ids at `:185` are in mono; `assign_task.targetId` explicitly allows typing an id (`action-fields.ts:697-701`).
- **Absence hints not connected to tasks.** `absenceHints` (`crew-plan.ts:474-511`) exists but the delegation board only shows `attendance` text (`people-desk.tsx:1353-1355`), not a blocked-task card with `Reassign`.
- **No "Waiting on results" lane.** Delegation lanes are `queued/assigned/in-review/done` (`people-desk.tsx:1280-1313`), not the prompt's four-column board with a lab-wait column.

## Proposed UX

- **Crew panel / Field hands:** cards with name, skill, wage, today's hours, fatigue meter with numeric value, onboarding progress ("Day 6 of 14" via `onboardingNote`), and status chip (available/working/tired/injured/off today). Keep the "No field hands yet — hire in the Shop" empty state (`workforce-panel.tsx:84-88`).
- **Work order dialog** on `WorkerTaskWizard`: field and task preselected from the card; hand picker grouped Available / Tired / Off today / Injured with the reason on each disabled row (reuse `workerOptions` at `entity-options.ts:122-139` and show name + skill + fatigue + onboarding, not the mono id); an optional short instructions note with a clarity hint; a `hours` stepper (1 → shift cap, default from estimate) with `h`; live preview; one Confirm.
- **Confirm block:** "6 h base × 1.25 onboarding = 7.5 h · $142 wage · Fatigue 42 → 57 (estimate) · Scouting reveals pest pressure" — the onboarding multiplier as a labelled line, not folded into the total. End on the shared receipt stage (`game-flows.tsx:216,295`) showing the plan-queue entry with `Assign another`/`Done`, mirrored in the journal.
- **Soil lab tab + pending chip:** add a "Waiting on results" column to the delegation board (`people-desk.tsx:1311-1313`) showing "Results in 1-3 days, expected day 12"; field detail gets a pending chip; when the result lands it appears in the inbox with the reading and a recommended follow-up (fertilize/irrigate/harvest support) and the chip clears. Never show `0` nutrients while pending.
- **Recovery cards:** a tired/injured/no-show hand keeps the task on the board with `Reassign`/`Hire` and the absence reason from `absenceHints` (`crew-plan.ts:474-511`); a hand quitting while a sample is out keeps the sample in the lab tab with its expected day.
- **Per mode:** Guided Farm makes the first scouting objective cheap and reversible with a first soil test on an affordable field; Manual keeps the workforce/field-work/payroll tools and raw forms; the AI cockpit shows each hand-day as a job card with tasks, hours, results and the pending lab queue, with `humanizeTool` labels (`decision-trace-panel.tsx:48-50`), no juice.

## Data and server needs

- Publish a pending-soil-test projection: `sampleId`, `fieldLabel`, `status: in-transit|at-lab|ready`, `expectedDay`, `resultDay`, `reading` and `recommendedAction`; nothing is inferred client-side.
- Publish `hoursBreakdown[]` for an assignment (base, onboarding multiplier, vague-instruction multiplier) and `fatigueBefore/AfterEstimate` and `fieldOutcome` so the confirm block can be honest.
- Publish `instructionsClarity` hint and whether a multiplier will apply before confirm; accept the note as a plain string.
- Publish absence/blocked reasons per task via `absenceHints` so a reassignment card can name them; keep hand ids in titles only.
- Return an assignment receipt (hand, breakdown, cost, fatigue, expected outcome, day) into inbox/journal. Privacy: farm labour and field data; AI cockpit calls keep autonomy labels.

## Accessibility

- Full keyboard path Crew → hand → action; Enter confirms, Escape cancels, focus trapped and returned (`action-dialog.tsx:166,264`); fatigue/ramp meters carry text values and icons; colour is never the only signal.
- Units spelled out (hours, $/hour, bu/acre, fatigue points) with thousands separators (`lib/format.ts`); reduced motion stops meter animation and changes are announced in a polite live region (`global.css:216-218,263-264`).
- At 360 px the work order dialog stays one column with no horizontal overflow; hours stepper and Confirm keep 44 px targets; axe serious/critical clean; each hand option's accessible name is its visible label ("Ana, skill 0.6, tired"), not an index.
- "Onboarding" is explained inline as "new hands take longer for their first 14 days" (reuse `glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** the student can open a field card, read a task and hire from the Shop.
- **Likely misconception:** a new hand works at full speed. New hands carry an onboarding multiplier for 14 days and vague instructions add about half again as much time.
- **First success:** hire a hand, assign scouting with clear instructions, and read the journal line with hours and findings.
- **Teaching order:** hiring and onboarding badge → assignment with hours preview → instructions → the soil-test wait → training.
- **Safe practice:** the first scouting objective is cheap and reversible; the first soil test is on a field the student can afford to wait on.

## Usability risks

- **Writing vague instructions** - prevention: instruction field shows a clarity hint and preview includes the multiplier; recovery: edit the note before confirm.
- **Expecting a soil test instantly** - prevention: pending chip shows "Results in 1-3 days, expected day 12"; recovery: Soil lab tab tracks status.
- **Assigning a tired hand** - prevention: fatigue value and "recover 12 points overnight" note; recovery: `Assign someone else`.
- **Losing queued work on a no-show** - prevention: blocked task stays on the board; recovery: `Reassign`.
- **Pending soil test read as zero nutrients** - prevention: nutrient panel says `Not sampled` or `Results pending (day 2 of 3)`, never `0`; recovery: pending chip opens the Soil lab tab.
- **Unavailable hand looking selectable** - prevention: disabled hands keep their reason (`Off today`, `Fatigue 88`) in the picker; recovery: picker points at the next best hand.
- **Confirm disabled by a skill floor with no face reason** - prevention: button reads "Needs skill 0.5 — Train / Pick another hand"; recovery: fix opens training or the picker with focus returned.

## Emotional experience and pacing

- **Before:** optimism about the first hire. **During:** the rhythm of assign, wait, read.
- **After:** satisfaction at a full field log; patience during lab waits.
- **Peak and ending:** the first soil result arriving in the inbox is the peak; the evening handoff is the ending. Remove the feeling that the lab wait is a dead end.

## Juice and feedback moments

- **Soil test lands** (level 2): inbox entry appears with the reading and the field chip clears; reduced motion: instant entry; sound: none.
- **Journal line posts** (level 1): work line with hours and findings appears; reduced motion: same; sound: none.
- **Onboarding completes** (level 2): ramp badge disappears from the hand card; reduced motion: instant removal; sound: none.

## Open questions

- Do students plan around a three-day lab wait, or do they forget the sample exists?
- Is the onboarding multiplier legible as growth rather than a penalty?
- Should instruction clarity be scored, or only hinted before the penalty?
- Does a "Waiting on results" lane make the wait feel active or merely like a blank column?

## Acceptance criteria

- [ ] A student can hire a field hand and assign scouting without reading JSON or a tool name.
- [ ] The hours preview includes the onboarding multiplier before confirm.
- [ ] A soil test stays visibly pending for up to three days with an expected day and arrives in the inbox.
- [ ] Going over eight hours shows the fatigue consequence before commitment and recovers overnight.
- [ ] A blocked assignment names the reason and offers the next valid action.
- [ ] Injured/absent hands never silently drop queued work.
- [ ] The hand picker is grouped with disabled reasons; hours are bounded, unit-labelled and defaulted.
- [ ] The confirm block shows the hours breakdown, cost, fatigue before → after and outcome, ending in a receipt.
- [ ] A pending soil test reads `Results pending (day N of M)`, never `0 nutrients`.
- [ ] No raw tool name, JSON, worker id or enabling-tool name appears on a player surface.
- [ ] At 360 px the dialog has no horizontal overflow, 44 px targets and axe-clean.
- [ ] A test names that vague instructions add the multiplier, a tired hand is blocked, and a no-show keeps the task on the board.

## Core dependencies (out of scope)

- The exact lab latency draw, ramp extension in peak seasons, the field skill floor and the fatigue formula live in the engine (`src/farmbench/engine/...`); the UX displays and explains them, not recompute.
- Payroll penalties and workers' compensation math are engine-side; show totals and plain reasons only.
- Off-duty life is intentionally not simulated — no housing or family screens.
- A pending-soil-test projection with expected day and a per-task hours breakdown must be published by the server before the UI can promise the lab loop and breakdown described here.
