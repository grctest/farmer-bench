# Stockperson (stock handling and health specialty) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-08-stockperson.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Husbandry actions, a herd health page with withdrawal clocks, a condition gauge and quarantine/sale blocks exist, but the stockperson specialty, health-task list, diagnostics panel, quarantine pen, biosecurity checklist and movement records are not surfaced.

## What the prompt asks for

- Make routine herd health a checklist the player can run, not a hidden stat.
- Reward timely handling: condition scoring, drenching, footbath, shearing, quarantine, movement checks and deadstock disposal.
- Make biosecurity a gate with consequences, not a notice.
- Show that the stockperson is a specialty on a worker, with no separate wage band.
- Keep diagnostics readable so a looming health issue is visible before it is a loss.
- Provide a herd health card, a stockperson chip, a diagnostics panel, a quarantine pen, a biosecurity checklist, movement records and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign the stockperson specialty | no | yes | no | `manage_workforce action=specialty` (`src/farmbench/tools/registry/workforce.ts:213-232`) over `WORKER_SPECIALTIES.stockperson` (`src/farmbench/engine/workforce.ts:39-45`); no Guided chip or action |
| Specialty chip and qualified chores | no | no | no | `stockChoresQualified` and `specialty` are published per hand (`src/farmbench/engine/observe-views.ts:3951-3958`, `:4066-4073`) but dropped by the workers projection (`src/_elysia/app/src/sessions/observation.ts:1049-1064`) |
| Herd health task list with due dates | partial | partial | no | The Health tab shows withdrawal clocks and alerts (`src/_astro/src/components/game/animals-desk.tsx:711-720`); `readiness.herdCare` carries `due` and `dueDay` (`src/farmbench/engine/observe.ts:1629-1648`) but is unread (`protocol.ts:955` is `unknown`) |
| Diagnostics panel (BCS, parasite, foot, mortality, lab) | partial | partial | no | Condition gauge with body-condition detail (`animals-desk.tsx:690`; `src/_astro/src/game/herd-plan.ts:476-521`); `latestHerdDiagnostics` are computed (`observe-views.ts:4135-4145`) but never shown; no parasite, foot or mortality bands |
| Quarantine pen with days remaining | partial | partial | no | `Quarantine a herd` Guided action (`action-catalog.ts:264-271`) and sale block (`herd-plan.ts:622-652`); no pen view, release criteria or return action |
| Biosecurity checklist | no | no | no | Only a glossary entry (`glossary.ts:185-190`) and a standstill alert (`observe-alerts.ts:3011-3020`); no visitor log, equipment cleaning or isolation rows |
| Movement records with regulator gate | no | partial | no | Movement and permit machinery exists (`src/farmbench/engine/livestock-movements.ts:221-439`) and a `get_livestock_movements` tool, but no record card or gate view in the dashboard |
| FEC and drench | partial | yes | no | `Deworm a herd` action (`action-catalog.ts:363-371`) over `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:344-351`); the parasite reading is never shown before or after |
| Footbath, shear and inspect | partial | yes | no | `Shear a flock` is Guided (`action-catalog.ts:373-382`); `foot_trim` and `inspect` exist only in the generic care form (`src/farmbench/engine/care.ts:58-133`) |
| Deadstock disposal | no | yes | no | `dispose` is a care task in the generic form (`care.ts:128-133`); no Guided entry |
| Train or certify | partial | yes | no | Training card and exam attempts (`people-desk.tsx:996-1041`); `certify` in `manage_workforce` (`workforce.ts:264-285`); `vet_assistant` is a listed exam (`workforce.ts:1148-1155`) |
| AI herd-health job view | no | no | partial | Cockpit shows a raw log, decision timeline and recent decisions (`src/_astro/src/islands/AIScreen.tsx:759-820`, `:951-992`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The specialty is invisible.** `stockperson` gates vaccinate, deworm, foot trim, vet, inspect and shear (`workforce.ts:123-133`) with a 0.5 skill floor (`workforce.ts:103-112`), yet no UI names the chip or the requirement until a form refuses.
- **Health work is a pile of buttons.** There is no due-date list with a skill badge and a `why it matters` line; the Health tab shows clocks, not the next check.
- **Diagnostics are not readable.** BCS appears only inside a condition gauge, and the parasite, foot, mortality and lab readings are computed and dropped.
- **Quarantine has no pen.** The player can start quarantine but cannot see who is inside, why, days remaining or the release criteria.
- **Biosecurity is a word in the glossary.** Only a standstill alert exists; there is no checklist with pass or gap.
- **Movement paperwork is a raw tool.** No pending/submitted/cleared list with the regulator gate.
- **No deadstock path.** Disposal is buried in the generic husbandry form.
- **The empty state does not teach.** `No herds on the farm yet` (`animals-desk.tsx:935`) does not mention that health checks will queue for want of a stockperson.

## Proposed UX

- **Crew card - Stockpersons section:** a chip (`Stockperson: skilled` or `Stockperson needed: skill 0.5+`), qualified-chore count, fatigue and a worker link with the note `paid at the normal crew rate`.
- **Herd health card:** one card per herd with a short task list: task, due date, assigned hand and skill badge, status. Each row expands to a three-sentence `why it matters`. A single `Run next check` button covers the most overdue task.
- **Diagnostics panel:** at most four rows (body condition, parasite load, foot score, mortality), each a sparkline plus the latest value plus a band word (`BCS 2.8 - thin`). A `Show table` disclosure gives the exact numbers and dates.
- **Quarantine pen:** animals inside with entry reason, days remaining, release criteria and `Return to pen` / `Vet visit` buttons. The sale block stays visible on the herd.
- **Biosecurity strip:** rows for arrivals, equipment cleaning and standstill, each `Pass` or `Gap` with a one-line consequence and a fix link. When the engine reports no visitor or equipment state, the strip shows only the rows it can honestly fill and says so.
- **Movement records:** `Pending`, `Submitted`, `Cleared` with the regulator gate and the next action per row.
- **Empty state:** `No stockperson assigned. Health checks will queue until someone covers them.` with `Assign`, `Hire` and `Train`.
- **Primary flow:** the herd card says `Body condition check due` -> the task row opens with the assigned hand and `0.25 h` -> the player runs it -> the reading updates on the diagnostics panel with its band word -> the journal records `Ana scored Dairy 12 at BCS 2.8 (thin)` -> an overdue row stays visible with `Run now`.

## Data and server needs

- Extend the workers projection (`src/_elysia/app/src/sessions/observation.ts:1049-1064`) with `specialty` and `stockChoresQualified` from `observe-views.ts:3951-4073`.
- Type and surface `readiness.herdCare` (`protocol.ts:955` is `unknown`): `due`, `dueDay`, `beddingAgeDays`, `neglected`, `withdrawalTicks`, `disease` and the latest diagnostics (`src/farmbench/engine/observe.ts:1629-1648`; `observe-views.ts:4135-4174`).
- Add a typed movement view from `movementPage` / `certificateForHerd` (`src/farmbench/engine/livestock-movements.ts:408-439`) with gate status and the enabling tool.
- Project the stockperson skill floor and specialty-per-task map (`workforce.ts:103-133`) into the task row's badge so the UI explains refusals before submit.
- Include `wagesPayableCents` and per-hand accrued pay (`src/farmbench/engine/labor.ts:134-147`).
- Add a biosecurity read (arrival standstill, premises, equipment) only where engine state exists; visitor and equipment-cleaning rows need new engine state and are recorded as a dependency.

## Accessibility

- Keyboard path through the task list with Enter to run and Esc to close.
- Readings are always numbers plus a band word (`BCS 2.8, thin`), never colour alone.
- Tables of animals and movements collapse into per-animal cards on narrow screens.
- Reduced motion disables sparkline animation; data is also available as a table.
- Dates are shown in full (`Tue, Mar 12`) with relative hints (`in 3 days`).
- Warning text is plain language and explains unfamiliar terms inline.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need health checks and can read a diagnostic band.
- **Likely misconception:** health work only treats sick animals. Routine checks find issues before they become losses, and quarantine and biosecurity protect the whole herd.
- **First success:** run a body condition score with the stockperson and see the reading recorded on the herd card.
- **Teaching order:** the herd health task list, one diagnostic, quarantine, then movement records.
- **Safe practice:** the first herd starts with basic chores and BCS, and an overdue check is recoverable with `Run now`.

## Usability risks

- **Moving an animal out of quarantine early** - prevention: the pen shows days remaining and release criteria; recovery: `Return to pen` or `Vet visit`.
- **Ignoring a biosecurity gap** - prevention: the row marks the gap with a consequence; recovery: the fix link runs the cleaning before the next arrival.
- **Missing the specialty gate** - prevention: the task row names `skill 0.5+` and `stockperson` with the buttons Assign, Hire, Train; recovery: train or assign.
- **Treating a diagnostic as a settled diagnosis** - prevention: readings are numbers plus band words and the follow-up is shown separately; recovery: the recommended follow-up is its own action.
- **Assuming a queued health task runs while the hand is injured** - prevention: the hand row shows `Unavailable: injured, back in N days`; recovery: `Reassign`.

## Emotional experience and pacing

- **Before:** stewardship for the herd and a health list that looks handled.
- **During:** methodical checks with a detective's attention, one reading at a time.
- **After:** reassurance from clean readings; urgency handled at a breach.
- **Peak and ending:** a cleared quarantine is the peak; the biosecurity checklist is the ending. Remove the feeling that a missed check is invisible.

## Juice and feedback moments

- **Reading recorded** (level 2): the diagnostic sparkline gains the new point and the band word updates; reduced motion: the table row updates; sound: none.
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
- [ ] The result is visible in the journal/inbox and inspectable.

## Core dependencies (out of scope)

- The exact diagnostic models, parasite dynamics, disease transmission, skill floor and treatment effects live in the engine; the UX presents the readings and consequences.
- Off-duty life is absent by design; there is no housing or family dimension to the stockperson.
- Regulatory movement rules and their exact penalties are engine/catalog behavior; the UX shows the gate and the remedy.
- Visitor-log and equipment-cleaning biosecurity state does not exist yet; the checklist can only show engine-reported rows until it does.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - **The specialty is invisible.** `stockperson` gates vaccinate, deworm, foot trim, vet, inspect and shear (`workforce.ts:123-133`) with a 0.5 skill floor (`workforce.ts:103-112`), yet no UI names the chip or the requirement until a form refuses. - still open
  - **Health work is a pile of buttons.** There is no due-date list with a skill badge and a `why it matters` line; the Health tab shows clocks, not the next check. - still open
  - **Diagnostics are not readable.** BCS appears only inside a condition gauge, and the parasite, foot, mortality and lab readings are computed and dropped. - still open
  - **Quarantine has no pen.** The player can start quarantine but cannot see who is inside, why, days remaining or the release criteria. - still open
  - **Biosecurity is a word in the glossary.** Only a standstill alert exists; there is no checklist with pass or gap. - still open
  - **Movement paperwork is a raw tool.** No pending/submitted/cleared list with the regulator gate. - still open
  - **No deadstock path.** Disposal is buried in the generic husbandry form. - still open
  - **The empty state does not teach.** `No herds on the farm yet` (`animals-desk.tsx:935`) does not mention that health checks will queue for want of a stockperson. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
