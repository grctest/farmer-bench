# Qualification and daylight gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/14-qualification-daylight-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine really gates binding on skill, specialty, certification, fatigue and daylight, and it publishes per-worker `qualifiedOperations` plus per-order gate truth, but the Crew panel shows only raw stats: there is no eligibility list with reasons, no daylight window, no next-up indicator and no order card saying it waits for a qualified operator.

## What the prompt asks for

- A Crew board with worker cards: skill badges, authority, a fatigue meter with a word ("rested", "tired", "exhausted") and "available until dusk".
- An Assign dialog where eligible workers are bright and ineligible workers are dimmed with a plain reason each ("needs spraying certificate", "too tired", "off shift after dusk").
- Binding gated by real qualification and authority for the operation.
- An over-tired operator fails the gate instead of binding anyway.
- Only operators inside daylight hours are considered.
- The next eligible queued order is chosen, not skipped, and an order with no eligible operator stays queued with a named reason.
- The bound operator's qualification, fatigue and daylight window are inspectable in a receipt.
- The student learns that a farm runs on people with limits.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew board with skills, fatigue, authority | partial | partial | partial | `WorkforcePanel` shows role, skill, wage, fatigue, morale, certifications, injury/illness (`workforce-panel.tsx:76-130`); no authority or daylight |
| Fatigue meter with a word | partial | partial | no | A `MetricGauge` with "Fatigue · skill" exists in the task wizard (`worker-task-wizard.tsx:171-177`) and warns at 70 (`worker-plan.ts:62-67`); no rested/tired/exhausted words |
| Eligibility list with reasons | no | no | no | The engine publishes `qualifiedOperations` per worker (`observe.ts:1483`, `observe-views.ts:4107`) but no frontend reads it; `workerChoices` keeps only id, name, role, skill, wage, fatigue, flags (`worker-plan.ts:13-46`) |
| Qualification enforced on bind | yes (engine) | yes (engine) | yes (engine) | `operatorQualifiedForOperation` checks skill floor, specialty, certifications, CDL and spend authority (`scheduler/index.ts:287-400`) |
| Fatigue blocks binding | yes (engine) | yes (engine) | yes (engine) | Bound operator re-checked each tick at fatigue >= 90, injury or illness (`scheduler/index.ts:844-860`), pausing with `operator_exhausted` (`:861-876`) |
| Daylight gate | yes (engine) | yes (engine) | yes (engine) | `phaseCapacity` derives `fieldHours` from daylight overlap (`capacity.ts:504-509,1031-1047`); `daylightLegal` is published per order (`observe.ts:1679-1680`, `observe-views.ts:1661-1663`) |
| Daylight window shown to the player | no | no | no | No frontend reads `daylightLegal` or the daylight hours; the clock shows phase only |
| Next eligible order indicator | no | partial | no | Queue position per machine exists in the booking board (`machine-dossier.ts:543-585`); no farm-wide next-up or skip explanation |
| Order card "waiting for a qualified operator" | no | no | no | No order cards exist; `workOrders` is `unknown[]` (`protocol.ts:1201`) |
| Binding receipt (worker, hours, daylight) | no | partial | partial | Tool envelopes carry primitive fields only (`manager.ts:273-285`); no receipt component |
| Paused reason per worker | partial | partial | partial | Machine dossier maps paused statuses to next steps (`machine-dossier.ts:508-538`); no per-worker reason list |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `qualifiedOperations` is computed with the same `operatorQualifiedForOperation` the scheduler uses (`observe-views.ts:4107`) and then never displayed; the Assign wizard shows only fatigue and skill (`worker-task-wizard.tsx:143-177`).
- `workerChoices` drops certifications, specialty, shift hours, hours used today and parlor qualification even though `CrewReadinessObservation` publishes them (`observe.ts:1473-1535`, `worker-plan.ts:13-46`).
- No daylight window is shown anywhere; `daylightLegal` and `daylightHoursForRunDay` are engine-only reads (`capacity.ts:504-509`), so "available until dusk" has no UI source.
- The order card that should say "Waiting - no qualified operator free" does not exist; order state reaches the UI only through the equipment booking board (`equipment-desk.tsx:1145-1160`).
- The next-up indicator is absent; queue order is visible only per selected machine (`machine-dossier.ts:543-585`), not farm-wide with reasons for the skipped orders.
- Assignment preview does not name the worker's fatigue after the job or the remaining daylight; the task wizard quotes base wage and generic warnings only (`worker-task-wizard.tsx:88-110`).
- `assign_task`, `delegate_work_order`, `rest_worker` and `set_worker_schedule` are generic specialist/curated forms with no eligibility grouping (`action-catalog.ts:464-470,1250-1265`).
- `suggestions.ts:281-292` surfaces a "Rest the crew" suggestion at fatigue 70, but nothing connects it to the order that will fail to bind.

## Proposed UX

- **Crew board:** worker cards with a role icon, skill badges, an authority line ("owner" or "foreman - may assign water rounds"), a fatigue meter plus word, and "available until 19:40" or "off shift - dawn at 06:10". Cards sort eligible first.
- **Assign dialog:** eligible workers on top, each with why they qualify ("skill 0.62, spray cert, rested, 5 h of light left"); ineligible workers below, dimmed but readable, with one plain reason each ("too tired - fatigue 92", "needs a spray certificate", "no daylight left this phase"). Reasons come from the engine gate, never a UI guess.
- **Order card:** "Waiting - no qualified operator free" with the missing requirement ("spray certificate") and a link to the crew board.
- **Next-up indicator:** "Next up: #44 harvest F-12 - #31 waits for a spray-certified hand" so the choice is explained, not silently reordered.
- **Binding receipt:** on bind, "Maya bound to #44: harvest, 3 h, daylight 06:10-19:40, fatigue 34 -> 58 after".
- **Rest inline:** on a fatigued card, "Rest 4 h" with the recovered fatigue preview and the order it would unblock.
- **Pause card copy:** "Paused - Maya is too tired. Rest her or pick another operator." with both actions inline.
- **Empty state:** "No crew hired. Hire workers to assign orders."
- Primary flow: read the Crew board -> open an order -> see eligible and ineligible workers with reasons -> choose an eligible one -> read hours, fatigue after and daylight left -> confirm -> read the receipt.

## Data and server needs

- Type `workers` in `TurnContext` as `CrewMemberView` from `CrewReadinessObservation` (`observe.ts:1473-1535`) so the board can read `qualifiedOperations`, `certifications`, `specialty`, `shiftHours`, `hoursUsedToday`, `parlorQualified`, `fatigue` and `injury`.
- Publish `daylightHours`, sunrise/sunset and `daylightLegal` in the turn context from `daylightHoursForRunDay`/`phaseCapacity` (`capacity.ts:504-509,1031-1047`).
- Type `workOrders` (`protocol.ts:1201`) with `status`, `operatorId`, `operatorQualified`, `operatorFatigue`, `daylightLegal` and `pausedReason` (`observe.ts:1672-1680`).
- Add an eligibility projection per order and worker built by `operatorQualifiedForOperation` with a machine-readable reason code (`scheduler/index.ts:287-400`), never re-implemented in the client.
- Expose the next-up and skipped-order explanation from the queue ordering (`work-orders.ts` sort path) rather than computing it in the UI.
- Keep qualification, fatigue and daylight gates engine-owned; the UI displays the decision.

## Accessibility

- Eligibility is text plus icon; dimmed names still announce their reason.
- Fatigue uses a meter plus a word, never colour alone.
- Daylight is a time range ("06:10 - 19:40"), not a tint on the field.
- The Assign dialog is keyboard-navigable with eligible and ineligible groups announced as such.
- Reduced motion: the fatigue meter updates without animation.
- Sound is opt-in: a soft confirmation on assignment and a gentle warning at exhaustion.

## Player mental model and learnability

- **Prerequisites:** the student knows people do the work and can get tired.
- **Likely misconception:** "Any free worker can run any machine." The eligibility list and the per-worker reasons correct it.
- **First success:** assigning the one qualified, rested worker and seeing the order bind.
- **Teaching order:** worker card -> eligibility list -> fatigue -> daylight -> next-up indicator -> rest.
- **Safe practice:** Practice mode; assignments can be swapped without losing the worker.

## Usability risks

- **An unqualified operator binds** - prevention: the gate is enforced and the dialog only offers eligible workers (`scheduler/index.ts:287-400`); recovery: the receipt names the operator and the order can be swapped.
- **A fatigued operator is overworked** - prevention: the fatigue gate blocks and offers rest (`:840-890`); recovery: the worker card shows recovery after rest.
- **The next eligible order is skipped** - prevention: the next-up indicator explains the choice; recovery: the queue order is reportable.
- **Trust risk - the bound operator's reasons are hidden** - prevention: the binding receipt lists qualification, fatigue and daylight; recovery: the worker card is one click away.

## Emotional experience and pacing

- **Before:** responsibility - the crew depends on a good plan.
- **During:** care while balancing skills, rest and light.
- **After:** pride when the right person does the right job.
- **Peak and ending:** the peak is a perfect assignment at the edge of daylight; the ending is a rested crew at day close. Remove the feeling that workers are faceless resources.

## Juice and feedback moments

- **Assignment** (level 1): the worker chip connects to the order and the hours tick; reduced motion: chips appear joined; sound: a soft confirmation, opt-in.
- **Order binds** (level 2): the receipt stamps with the worker's name and the daylight window; reduced motion: static receipt; sound: a two-note chime, opt-in.
- **Crew day complete** (level 2): the board shows everyone rested or done; reduced motion: final board; sound: a quiet end-of-day tone, opt-in.

## Open questions

- How should fatigue be taught without making the first day feel punishing?
- Should daylight be a hard gate or a soft warning for urgent harvest work?
- Can a student override a gate with an explicit risk acknowledgement, and would that teach the right lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unqualified or over-fatigued operator cannot bind an order.
- [ ] Only operators inside daylight hours are considered, and the window is shown.
- [ ] The next eligible queued order is selected, and skipped orders show why they wait.
- [ ] The bound operator's qualification, fatigue and daylight window are inspectable.
- [ ] An order with no eligible operator stays queued with a named reason.

## Core dependencies (out of scope)

- The engine owns qualification, authority, fatigue and the daylight gate (`scheduler/index.ts`, `scheduler/capacity.ts`); the UI displays the decision and never re-implements it.
- Worker stats and rosters come from the labour systems (`labour-management.ts`, `workforce.ts`); the crew board reflects them.
- The scheduler's queue selection is engine authority (`scheduler/work-orders.ts`); the UI explains the outcome.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `qualifiedOperations` is computed with the same `operatorQualifiedForOperation` the scheduler uses (`observe-views.ts:4107`) and then never displayed; the Assign wizard shows only fatigue and skill (`worker-task-wizard.tsx:143-177`).
  - `workerChoices` drops certifications, specialty, shift hours, hours used today and parlor qualification even though `CrewReadinessObservation` publishes them (`observe.ts:1473-1535`, `worker-plan.ts:13-46`).
  - No daylight window is shown anywhere; `daylightLegal` and `daylightHoursForRunDay` are engine-only reads (`capacity.ts:504-509`), so "available until dusk" has no UI source.
  - The order card that should say "Waiting - no qualified operator free" does not exist; order state reaches the UI only through the equipment booking board (`equipment-desk.tsx:1145-1160`).
  - The next-up indicator is absent; queue order is visible only per selected machine (`machine-dossier.ts:543-585`), not farm-wide with reasons for the skipped orders.
  - Assignment preview does not name the worker's fatigue after the job or the remaining daylight; the task wizard quotes base wage and generic warnings only (`worker-task-wizard.tsx:88-110`).
  - `assign_task`, `delegate_work_order`, `rest_worker` and `set_worker_schedule` are generic specialist/curated forms with no eligibility grouping (`action-catalog.ts:464-470,1250-1265`).
  - `suggestions.ts:281-292` surfaces a "Rest the crew" suggestion at fatigue 70, but nothing connects it to the order that will fail to bind.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
