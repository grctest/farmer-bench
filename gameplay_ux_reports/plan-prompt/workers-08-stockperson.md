# Stockperson (stock handling and health specialty) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-08-stockperson.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the specialty exists, herd care publishes disease, quarantine, withdrawal and bedding chips, the sale gate blocks quarantined sales, health-programme and diagnostic tools are now reachable from the action catalog, and a read-only `get_herd_health_status` tool exists, but there is still no herd-health task list, no diagnostics panel with band words, no quarantine pen with release criteria, no biosecurity checklist and no movement board; the status tool has no dashboard surface at all. Compared with the previous report, the programme has a player entry point and a status reader, while the herd page still prints a raw enabling tool as its `Next step`.

## What the prompt asks for

- Routine herd health as a runnable checklist, not a hidden stat.
- Timely handling rewarded: condition scoring, drenching, footbath, shearing, quarantine, movement checks, deadstock disposal.
- Biosecurity as a gate with consequences, not a notice.
- The stockperson shown as a specialty on a worker, with no separate wage band.
- Diagnostics readable so a looming issue is visible before a loss.
- A herd-health card, a diagnostics panel, a quarantine pen, a biosecurity checklist, movement records and an empty state.
- An untested metric reading `Not tested`, never 0 or a flat line at zero.
- Running a check ending in a receipt with the reading, supplies used and the money line.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign the stockperson specialty | partial | partial | no | `workerSpecialty` offers `Stockperson` (`src/_astro/src/game/action-fields.ts:170-176`) via `manage_workforce` (`:671-676`); the worker card prints `specialty stockperson` (`people-desk.tsx:327-329`); the card shows only the specialty and any published `specialtyNote` (`people-desk.tsx:402-404`) |
| Set a health rotation | partial | partial | no | `manage_workforce` carries `task`, `assignees`, `intervalDays` (`action-fields.ts:671-686`); duty records are flat rows on the People desk (`people-desk.tsx:1744-1752`); no health-specific rotation view |
| Health task list with due dates | partial | partial | no | `schedule_health_programme` and `run_herd_diagnostic` are registered (`src/farmbench/tools/registry/herd-health.ts:22-56, 58-123`) and exposed as actions (`action-catalog.ts:636-643, 524-532`); `dueHealthTasks` and coverage exist (`herd-health-programme.ts:447, 486`) but no dashboard component renders them |
| Stockperson skill gate with a specific reason | partial | partial | no | A named worker without the stockperson specialty or availability is refused with `OPERATOR_NOT_QUALIFIED` and `enablingTool: manage_workforce` (`herd-health.ts:78-98`); the refusal is a tool error, not a task-row message with `Assign`, `Hire`, `Train` |
| Condition score reading | partial | partial | no | `track_condition` seeds the 14-entry buffer and reports `trend` (`animal-care.ts:924-975`); the herd page prints only `Body condition score N` as band detail (`herd-plan.ts:614-660`, score at `:631`); no sparkline |
| Drench / FEC | partial | partial | no | `husbandry_task` supports deworm (`animal-care.ts:364`); herd work shows drench resistance (`animals-desk.tsx:158-165`); no FEC reading panel |
| Footbath or shear | partial | partial | no | `dip_footbath` is registered (`animal-care.ts:1872-1874`); no foot-score readout or shearing card on the herd page |
| Quarantine with days remaining and release criteria | partial | partial | no | The herd-care chip shows `quarantine` beside the pathogen and severity (`animals-desk.tsx:2258-2260`); standstill/quarantine days are read (`herd-plan.ts:1305-1316`) and the sale gate blocks (`:872-880`); no pen view or release criteria |
| Movement records with the regulator gate | partial | partial | no | `get_livestock_movements` is a read-only tool (`src/farmbench/tools/registry/foundation.ts:173`) with no dashboard reference; the office's generic record tabs (`office-dialog.tsx:239-240`) are the only place a record could appear |
| Biosecurity checklist | no | no | no | Only a glossary entry (`src/_astro/src/game/glossary.ts:210`); no checklist and no pass/gap rows |
| Diagnostics panel with band words | partial | partial | no | `latestHerdDiagnostics` is assembled into `herdCare` (`src/farmbench/engine/observe-views.ts:4774-4781`) but dropped by `herdCareRows` (`src/_astro/src/game/herd-plan.ts:100-147`); no sparkline component exists in the dashboard |
| Deadstock disposal with cost | partial | partial | no | `euthanize_livestock` exists (`animal-care.ts:1600`); no mortality card with method and cost on the herd page |
| Empty state for a missing stockperson | no | no | no | No stockperson-specific empty state; the generic crew message (`people-desk.tsx:522`) is the only text |
| AI cockpit herd-health job view | no | no | no | `AIScreen` is a model/job launcher with a live output stream and run history (`AIScreen.tsx:432-436, 620-732`); no tasks, diagnostics or quarantine state |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **Diagnostics exist in the engine and vanish in the UI.** `latestHerdDiagnostics` is mapped into the herd-care observation (`observe-views.ts:4774-4781`) and `herdCareRows` reads only due, bedding, disease, withdrawal and headroom (`herd-plan.ts:100-147`).
- **No BCS trend.** The history buffer and trend are produced (`animal-care.ts:924-975`) but the herd page prints one score (`herd-plan.ts:631`).
- **Quarantine is a word, not a pen.** No animals inside, entry reason, days remaining or release criteria; the sale gate blocks (`herd-plan.ts:872-880`) but does not explain release.
- **No biosecurity checklist.** There is no pass/gap/not-checked row for visitors, equipment cleaning or isolation (`glossary.ts:210` is the only trace).
- **No movement board.** The read tool returns records (`foundation.ts:173`); there is no pending/submitted/cleared lane with the regulator gate.
- **The health programme has no player surface (partly fixed).** Scheduling and diagnostics are action-catalog entries (`action-catalog.ts:636-643, 524-532`) and a status reader exists (`herd-health.ts:125-166`), but nothing lists due tasks or coverage for the player.
- **Untested reading risk.** The herd condition band falls back to welfare or `Unknown` (`herd-plan.ts:614-660`) and the milk SCC prints `Not reported` (`dairy-desk.tsx:210-214`); neither carries a `Not tested` band with the last sample date.
- **(new) The health status tool is registered and unreachable.** `get_herd_health_status` (`herd-health.ts:125-166`) has no reference anywhere in `src/_astro/src`, so its tasks, overdue work and coverage are published only to a tool index the player never sees.
- **(new) A raw tool name is printed as the next step.** The herd work card prints `Next step: {work.enablingTool}` (`animals-desk.tsx:168-170`) - values such as `run_herd_diagnostic` - where the lens requires a player-facing verb.

## Proposed UX

- **Herd health card (Animals desk, per herd):** a task list with due date, assigned hand, skill badge and status; each row expands to a short `Why it matters` and a `Run` form with the hand picker defaulting to the stockperson and a preview of hours and supplies.
- **Diagnostics panel:** one row per reading (body condition, parasite load, foot score, mortality, lab results) as sparkline plus latest value plus band word (`BCS 2.8, thin`), with `Not tested` and the last sample date when absent.
- **Quarantine pen:** animals inside with entry reason, days remaining and release criteria, plus `Clear quarantine` only when the criteria are met.
- **Biosecurity checklist:** visitor log, equipment cleaning and isolation rules, each row explicitly `pass`, `gap` or `not checked`, with a `Fix` link on a gap.
- **Movement records:** pending, submitted and cleared columns with the regulator gate shown on each.
- **Run receipt:** running a check ends on the reading, the band word, supplies used and the money line with `Run another` and `Done`; a screening result adds its recommended action.
- **Primary flow:** the herd card says `Body condition check due` -> the stockperson runs it -> the receipt records `BCS 2.8, thin` and the cost -> the sparkline gains a point -> a rising parasite line prompts `Drench` -> a new animal raises `Quarantine required` with days remaining.
- **Empty state:** `No stockperson assigned. Health checks will queue until someone covers them.` with `Assign`, `Hire`, `Train`.

## Data and server needs

- Project the diagnostics already present in `herdCare` into `HerdCareRow`, with kind, value, basis, day and band word (`observe-views.ts:4774-4781`; `herd-plan.ts:100-147`).
- Project BCS history and trend from `conditionScoreHistory` and the `track_condition` trend (`animal-care.ts:924-975`).
- Project due health tasks and programme coverage from the engine functions the tools already call (`herd-health-programme.ts:447, 486`; `herd-health.ts:125-166`).
- Publish quarantine release criteria and days remaining beside `disease.quarantined` (`observe-views.ts` herd-care row; `herd-plan.ts:1305-1316`).
- Publish a biosecurity state (visitor log, equipment cleaning, isolation) so the checklist has rows to show; none exists today.
- Add a movement-record projection with status and gate (`foundation.ts:173` only reads them).
- Add plain-language text for the health-gate refusals (`language.ts` tool-code copy; `herd-health.ts:78-98` returns the code).

## Accessibility

- Keyboard path through the task list: Enter runs, Escape closes, focus returns to the row.
- Readings are always numbers plus a band word (`BCS 2.8, thin`), never colour alone.
- Tables of animals and movements collapse into per-animal cards on narrow screens.
- Reduced motion disables sparkline animation; the data is also available as a table.
- Dates are full (`Tue, Mar 12`) with a relative hint (`in 3 days`).
- Warning text is plain language and explains unfamiliar terms inline.
- At 360 px movement and animal tables become per-animal cards with no horizontal overflow, and task-row buttons keep 44 px targets.
- The sparkline's accessible name is its latest value and band word, and the band word is part of each reading's name.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need health checks and can read a diagnostic band.
- **Likely misconception:** health work only treats sick animals. Routine checks find issues before loss, and quarantine and biosecurity protect the whole herd (`herd-plan.ts:851-921`; `glossary.ts:210`).
- **First success:** run a body condition score with the stockperson and see the reading recorded on the herd card.
- **Teaching order:** the herd health task list, one diagnostic, quarantine, then movement records.
- **Safe practice:** the first herd starts with basic chores and BCS, and an overdue check is recoverable with `Run now`.

## Usability risks

- **Moving an animal out of quarantine early** - prevention: the pen shows days remaining and release criteria; recovery: `Return to pen` or `Vet visit`.
- **Ignoring a biosecurity gap** - prevention: the checklist marks the gap with a consequence; recovery: `Clean equipment` before the next arrival.
- **Missing the specialty gate** - prevention: the task row names `skill 0.5+` with `Assign`, `Hire`, `Train`; recovery: train or assign.
- **Treating a diagnostic as a settled diagnosis** - prevention: readings are numbers plus band words and the follow-up is separate; recovery: the recommended action is its own button.
- **An untested metric drawn as 0 and read as healthy** - prevention: `Not tested` with the last sample date, never a zero point; recovery: the row offers the check.
- **An unchecked biosecurity item shown as pass** - prevention: each row reads `pass`, `gap` or `not checked`; recovery: the checklist needs one of the first two per row before it clears.

## Emotional experience and pacing

- **Before:** stewardship for the herd.
- **During:** methodical checks with a detective's attention.
- **After:** reassurance from clean readings; urgency at a breach.
- **Peak and ending:** a cleared quarantine is the peak; the biosecurity checklist is the ending. Remove the feeling that a missed check is invisible.

## Juice and feedback moments

- **Reading recorded** (level 2): the diagnostic sparkline gains the point and the band word updates; reduced motion: the table row updates; sound: none.
- **Quarantine cleared** (level 2): the animal leaves the pen and the record shows cleared; reduced motion: instant state; sound: none.
- **Biosecurity gap found** (level 1): the checklist row turns to gap with the reason and fix; reduced motion: same; sound: none.

## Open questions

- Do students act on a rising parasite sparkline before the band word changes?
- Is quarantine understood as protection rather than punishment?
- Should movement paperwork be a calendar task or a per-animal action?

## Acceptance criteria

- [ ] A student can assign a stockperson and run a body condition check without reading JSON.
- [ ] Each health task shows who did it, when, and what reading resulted.
- [ ] A quarantine or biosecurity breach has a visible herd consequence and a recovery action.
- [ ] Missing the required specialty blocks the task with a specific reason and next step.
- [ ] Diagnostics are visible before a health issue becomes a loss.
- [ ] The stockperson never appears with a separate wage band.
- [ ] An untested diagnostic reads `Not tested`, never 0 or a flat line at zero, and every reading carries its band word and unit.
- [ ] Running a check ends in a receipt with the reading, supplies used and money line; a missed check keeps its overdue row and consequence.
- [ ] Quarantine and movement actions name days remaining, release criteria or destination before confirm.
- [ ] The health status reader is reachable from a player surface, not only the tool index.
- [ ] Herd card and dialogs are axe clean, keyboard complete (Enter to run, Escape to close) and overflow-free at 360 px.
- [ ] A test names the behaviour: quarantine release is gated, a biosecurity gap blocks the next arrival, and a diagnostic is never shown as a diagnosis.

## Core dependencies (out of scope)

- Exact diagnostic models, parasite dynamics, disease transmission, the skill floor and treatment effects are engine rules; the UX presents the readings and consequences (`care.ts:260-313`; `herd-health-programme.ts:447-486`).
- Off-duty life is absent by design; there is no housing or family dimension to the stockperson.
- Regulatory movement rules and their penalties are engine/catalog behaviour; the UX shows the gate and the remedy.
