# Qualification, fatigue and daylight gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/14-qualification-daylight-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine enforces qualification, fatigue and shift gates and the dashboard surfaces per-worker readiness (fatigue band, certificates, qualified operations, blocked capabilities) plus per-order flags, but there is no daylight window on a worker card, no grouped eligible/ineligible assign picker with reasons, no rest verb on the card and no next-up explanation.

## What the prompt asks for

- Skill, authority, fatigue and daylight availability are visible before assignment.
- Binding is gated by skill and authority for the operation.
- An over-tired operator fails the gate instead of binding anyway.
- Only operators inside daylight hours are considered.
- The next eligible queued order is chosen, not passed over.
- An order with no eligible operator stays queued with a named reason.
- The Assign dialog groups eligible workers first and dims ineligible ones with a plain reason - never a greyed-out name with no explanation.
- The preview shows worker, hours, fatigue after and daylight left; the receipt repeats them.
- The student learns that a farm runs on people with limits.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Skills, authority and fatigue visible | partial | partial | partial | Crew card shows fatigue band, overtime, span, certifications, qualified operations, blocked capabilities and alternatives (`people-desk.tsx:300-440`); the simpler crew panel shows skill, fatigue, morale, certs only (`workforce-panel.tsx:87-155`) |
| Daylight availability per worker | no | no | no | Only an order-level `daylightLegal` flag (`work-orders-desk.tsx:143`) from field hours (`observe-views.ts:2088-2103`); no worker window or "available until dusk" anywhere |
| Qualification gate enforced | yes (engine) | yes (engine) | yes (engine) | `operatorQualifiedForOperation` (`index.ts:289-330`) and `availableOperatorIds` (`:2036-2070`) |
| Fatigue and shift gate | yes (engine) | yes (engine) | yes (engine) | `workerAvailable` / `workerWithinDailyShiftCap` inside `operatorQualifiedForOperation`; per-order `operatorQualified` flag (`protocol.ts:4150`) |
| Daylight considered before binding | partial | partial | partial | Field-hours gate in `observe-views.ts:2101-2103` and `capacity.ts:502-509`; no per-operator daylight consideration is shown |
| Next eligible queued order explained | partial | partial | partial | The queue is ranked by priority, due day, id (`work-orders-desk.tsx:77-90`) with a fairness note (`:330-351`); no "next eligible" indicator or why-earlier-waits line |
| Honest wait reason | partial | partial | partial | Order line shows `pausedReason`, "operator not qualified" and "no daylight" (`work-orders-desk.tsx:137-143`); not per worker and not per gate |
| Assign dialog grouped picker with reasons | no | partial | no | The task wizard lists all workers flat with a gauge and flags (`worker-task-wizard.tsx:164-232`); the generic operator picker lists ids and names (`action-catalog.ts:2046-2052`); no eligible/ineligible groups |
| Rest action on the crew card | no | partial | no | `rest_worker` exists in the labour registry (`labor.ts:830`), but no crew card or wizard button opens it |
| Binding receipt | partial | partial | partial | The generic action dialog receipt; no worker/hours/daylight/fatigue-after receipt |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- No worker daylight window is shown or projected. The only daylight signal is the field-level `daylightLegal` on an order, so "available until dusk" and "off shift after dusk" cannot be stated.
- The worker picker is ungrouped and defaults to the first worker in the list (`worker-task-wizard.tsx:49`) regardless of eligibility; ineligible workers are not annotated, so the player must infer why a choice fails later.
- Fatigue is a gauge and band but there is no "fatigue after" preview; the wizard explicitly defers modifiers to the engine ("Estimate only", `:120-124`).
- The shift check is a warning in the wizard (`worker-plan.ts:93-97`) rather than a bounded input; hours can be typed up to 12 regardless of the worker's remaining shift.
- There is no next-up indicator, so a queued order waiting for a qualified operator looks like any other queued order.
- `rest_worker` is buried in the specialist catalog, and a crew card never offers Rest even though rest is the recovery the prompt treats as a first-class action.
- The crew card lists ids in mono (`people-desk.tsx:326-327`) and the assign picker shows "Worker {name}" with the id; names and skills are not consistently the primary label.
- The order line's "operator not qualified" is a bare verdict with no missing requirement, and the paused reason text is engine jargon in places.

## Proposed UX

- **Crew board card.** Name and role first, skill badges, authority, a fatigue meter with a word ("rested / tired / exhausted"), "Available until dusk (19:40)" or "Off shift", hours today against shift, and a primary verb (Rest when tired, Assign when idle).
- **Assign dialog.** A grouped picker: eligible workers first, each with why they qualify ("spraying certificate, rested, 4 h left"); ineligible workers below with a reason chip ("needs spraying certificate", "too tired", "off shift after dusk"). The default is the first eligible worker, never a disabled one; hours are bounded to remaining daylight and shift.
- **Preview.** Worker, operation, hours, fatigue before -> after, daylight left at completion, and the wage estimate labelled as an estimate.
- **Receipt in the dialog.** "Bound - Maya, 2 h, spraying, daylight 06:10-19:40, fatigue 34 -> 41", with a Swap action instead of a toast and a closed dialog.
- **Order card.** "Waiting - no qualified operator free (needs spraying certificate)" plus "Next up: #31 spraying - Maya is the next eligible operator at 14:00".
- **Rest.** A rest action on the worker card with a preview of recovered fatigue and the hours it consumes.
- **Empty state.** "No crew hired. Hire workers to assign orders."

## Data and server needs

- Add per-worker `daylightStartHour`/`daylightEndHour` (or `availableUntil`) and `authority` to the worker projection; the crew card and picker read the same fields.
- Publish per-order `waitingOn` as structured gate results (skill, authority, fatigue, daylight, shift) from `operatorQualifiedForOperation` (`index.ts:289-330`) rather than reimplementing the gates in the UI.
- Publish `nextEligibleOrderId` and the reason earlier queued orders wait, from the scheduler's own queue selection.
- Keep the assign prefill (`worker_id`, `kind`, `hours`) tied to the engine's bounded inputs; the wizard already maps them (`worker-task-wizard.tsx:72-84`).
- The engine stays the only gate authority; the UI explains the decision and never computes eligibility itself.

## Accessibility

- Eligibility is text plus icon; dimmed names still announce their reason.
- Fatigue uses a meter plus a word, not colour alone.
- Daylight is a time range ("06:10 - 19:40"), not just a tint on the field.
- The Assign dialog opens with focus on the operator picker; arrow keys move through the eligible then ineligible groups, each group announced; Enter assigns; Escape cancels and returns focus to the order card.
- Reduced motion: the fatigue meter updates without animation.
- Sound is opt-in: a soft confirmation on assignment and a gentle warning at exhaustion.

## Player mental model and learnability

- **Prerequisites:** the student knows people do the work and can get tired.
- **Likely misconception:** "Any free worker can run any machine." The eligibility list and reasons correct it.
- **First success:** assigning the one qualified, rested worker and seeing the order bind.
- **Teaching order:** worker card -> eligibility list -> fatigue -> daylight -> next-up indicator -> rest.
- **Safe practice:** Practice mode; assignments can be swapped without losing the worker.

## Usability risks

- **An unqualified operator binds** - prevention: the gate is enforced and the dialog only offers eligible workers; recovery: the receipt names the operator and the order can be swapped.
- **A fatigued operator is overworked** - prevention: the fatigue gate blocks and offers rest; recovery: the worker card shows the recovery.
- **The next eligible order is skipped** - prevention: the next-up indicator explains the choice; recovery: the queue order is reportable.
- **Trust risk - the bound operator's reasons are hidden** - prevention: the receipt lists qualification, fatigue and daylight; recovery: the worker card is one click away.
- **An ineligible worker is dimmed without a reason** - prevention: every dimmed name carries its reason in text; recovery: the reason links to the certificate, rest or shift it names.
- **A missing fatigue value reads as rested** - prevention: an unpublished meter says "fatigue not available" and the gate is treated as unknown; recovery: the card shows the last known value.

## Emotional experience and pacing

- **Before:** responsibility - the crew is depending on a good plan.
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
- [ ] An order with no eligible operator stays queued with a named reason per worker.
- [ ] No raw worker id, skill code or JSON appears on a player surface; workers read by name and skills by their plain names.
- [ ] Every gate reason is visible text (skill, authority, fatigue, daylight) and the default operator is never a disabled one.
- [ ] The preview shows hours, fatigue after and daylight left before confirm, and the receipt repeats them after.

## Core dependencies (out of scope)

- The engine owns qualification, authority, fatigue and the daylight gate (`index.ts:289-330,2036-2070`); the UI displays the decision and never re-implements it.
- Worker stats and rosters come from the labour systems; the crew board reflects them.
- The scheduler's queue selection is engine authority; the UI explains the outcome.
