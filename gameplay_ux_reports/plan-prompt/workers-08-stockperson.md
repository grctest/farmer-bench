# Stockperson (stock handling and health specialty) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-08-stockperson.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the specialty exists, herd care publishes disease, quarantine, withdrawal and bedding chips, the sale gate blocks quarantined sales, and health-programme tools are registered with a stockperson skill gate, but there is no herd-health task list, no diagnostics panel with band words, no quarantine pen with release criteria, and no biosecurity checklist.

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
| Assign the stockperson specialty | partial | partial | no | `workerSpecialty` offers `Stockperson` (`src/_astro/src/game/action-fields.ts:166-172`) via `manage_workforce` (`:649-650`); the worker card prints `specialty stockperson` (`people-desk.tsx:326-329`); no skill-floor explanation |
| Set a health rotation | partial | partial | no | `manage_workforce` carries `task`, `assignees` and `intervalDays` (`action-fields.ts:649-660`); duty records are flat rows on the People desk (`people-desk.tsx:1738-1760`); no health-specific rotation view |
| Health task list with due dates | partial | partial | no | `schedule_health_programme` and `run_herd_diagnostic` are registered (`src/farmbench/tools/registry/herd-health.ts:29, 61-120`); `dueHealthTasks` and coverage are returned by a tool (`herd-health.ts:159-160`) but no dashboard component renders them |
| Stockperson skill gate with a specific reason | partial | partial | no | The diagnostic refuses a named worker without the stockperson specialty (`herd-health.ts:80-100`); the refusal text is a tool error, not a task-row message with `Assign`, `Hire`, `Train` |
| Condition score reading | partial | partial | no | `track_condition` starts a 14-entry BCS buffer and reports `bcsTrend` (`animal-care.ts:904-958`); the herd page shows only `Body condition score N` as detail (`herd-plan.ts:605-650`); no trend sparkline |
| Drench / FEC | partial | partial | no | `husbandry_task` supports deworm (`animal-care.ts:344-380`); herd work shows drench resistance (`animals-desk.tsx:140-146`); no FEC reading panel |
| Footbath or shear | partial | partial | no | `dip_footbath` is registered (`animal-care.ts:1853`); no foot-score readout or shearing card on the herd page |
| Quarantine with days remaining and release criteria | partial | partial | no | `CareDueCard` shows `quarantine` beside the pathogen and severity (`animals-desk.tsx:2150-2153`); the sale gate blocks a quarantined herd (`herd-plan.ts:853-921`); no pen view, days remaining or release criteria |
| Movement records with the regulator gate | partial | partial | no | `get_livestock_movements` is a read-only tool (`src/farmbench/tools/registry/foundation.ts:173`); the Records office lists raw records; no pending/submitted/cleared board |
| Biosecurity checklist | no | no | no | Only a glossary entry (`src/_astro/src/game/glossary.ts:209-215`); no checklist, no pass/gap rows |
| Diagnostics panel with band words | partial | partial | no | `latestHerdDiagnostics` (kind, value, basis, day) is assembled into `herdCare` (`src/farmbench/engine/observe-views.ts:4797-4807`) but dropped by `herdCareRows` (`herd-plan.ts:99-137`); no sparkline anywhere except the market close chart (`market-desk.tsx:299`) |
| Deadstock disposal with cost | partial | partial | no | `euthanize_livestock` exists (`animal-care.ts:1581`); no mortality card with method and cost on the herd page |
| Empty state for a missing stockperson | no | no | no | No stockperson-specific empty state; the generic crew message (`people-desk.tsx:520-521`) is the only text |
| AI cockpit herd-health job view | no | no | no | `AIScreen` is a job launcher with log and timeline (`src/_astro/src/islands/AIScreen.tsx:1-120`); no tasks, diagnostics or quarantine state |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **Diagnostics exist in the engine and vanish in the UI.** `latestHerdDiagnostics` is mapped into the herd-care observation (`observe-views.ts:4797-4807`) and `herdCareRows` reads only due, bedding, disease, withdrawal and headroom (`herd-plan.ts:99-137`).
- **No BCS trend.** The history buffer and trend are produced (`animal-care.ts:904-958`) but the herd page prints one score (`herd-plan.ts:605-650`).
- **Quarantine is a word, not a pen.** No animals inside, entry reason, days remaining or release criteria; the sale gate blocks but does not explain release (`herd-plan.ts:853-921`).
- **No biosecurity checklist.** There is no pass/gap/not-checked row for visitors, equipment cleaning or isolation (`glossary.ts:209-215` is the only trace).
- **No movement board.** The read tool returns records; there is no pending/submitted/cleared lane with the regulator gate (`foundation.ts:173`).
- **The health programme has no player surface.** Both tools are registered (`herd-health.ts:29, 61-120`) but nothing lists due tasks or coverage.
- **Untested reading risk.** The herd condition band falls back to welfare or `Unknown` (`herd-plan.ts:614-650`) and the milk SCC prints `Not reported` (`dairy-desk.tsx:209-214`); neither carries a `Not tested` band with the last sample date.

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

- Project the diagnostics already present in `herdCare` into `HerdCareRow`, with kind, value, basis, day and band word (`observe-views.ts:4797-4807`; `herd-plan.ts:99-137`).
- Project BCS history and trend from `conditionScoreHistory` and `bcsTrend` (`animal-care.ts:904-958`).
- Project due health tasks and programme coverage from the engine functions the tool already calls (`herd-health-programme.ts:449-495`; `herd-health.ts:159-160`).
- Publish quarantine release criteria and days remaining beside `disease.quarantined` (`observe-views.ts` herd-care row; `animals-desk.tsx:2150-2153`).
- Publish a biosecurity state (visitor log, equipment cleaning, isolation) so the checklist has rows to show; none exists today.
- Add a movement-record projection with status and gate (`foundation.ts:173` only reads them).
- Add `CODE_CODE` text for the health-gate refusals (`language.ts:3-30`, e.g. `CERTIFICATE_REQUIRED` at `:67`).

## Accessibility

- Keyboard path through the task list: Enter runs, Escape closes, focus returns to the row.
- Readings are always numbers plus a band word (`BCS 2.8, thin`), never colour alone.
- Tables of animals and movements collapse into per-animal cards on narrow screens.
- Reduced motion disables sparkline animation; the data is also available as a table.
- Dates are full (`Tue, Mar 12`) with a relative hint (`in 3 days`).
- Warning text is plain language and explains unfamiliar terms inline.
- At 360 px movement and animal tables become per-animal cards with no horizontal overflow, and task-row buttons keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need health checks and can read a diagnostic band.
- **Likely misconception:** health work only treats sick animals. Routine checks find issues before loss, and quarantine and biosecurity protect the whole herd (`herd-plan.ts:853-921`; `glossary.ts:209-215`).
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
- [ ] Herd card and dialogs are axe clean, keyboard complete (Enter to run, Escape to close) and overflow-free at 360 px.
- [ ] A test names the behaviour: quarantine release is gated, a biosecurity gap blocks the next arrival, and a diagnostic is never shown as a diagnosis.

## Core dependencies (out of scope)

- Exact diagnostic models, parasite dynamics, disease transmission, the skill floor and treatment effects are engine rules; the UX presents the readings and consequences (`care.ts:270-340`; `herd-health-programme.ts:449-495`).
- Off-duty life is absent by design; there is no housing or family dimension to the stockperson.
- Regulatory movement rules and their penalties are engine/catalog behaviour; the UX shows the gate and the remedy.
