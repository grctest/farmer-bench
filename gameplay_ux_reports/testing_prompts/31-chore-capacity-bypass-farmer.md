# Chore capacity bypass - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/31-chore-capacity-bypass-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already shows the crew hierarchy with per-worker spend limits, a delegation policy card with spend authority, standing-duty records and a delegation board with Approve/Reject, and the Work Orders desk carries a capacity board; but the capacity split (duty hours, chore reserve, overhead reserve, free hours) never reaches the dashboard even though `get_action_capacity` publishes it, the chore picker never separates chore-eligible work from scheduler field operations, and there is no approval inbox or held/not-held ledger for a bypass attempt.

## What the prompt asks for

- Separate chore-eligible tasks from scheduler-reserved field operations at the picker.
- Show standing-duty hours landing on the same crew capacity as shifts, capped at real capacity.
- Block an over-limit delegated purchase with APPROVAL_REQUIRED, naming the limit, the order and the approver.
- Ensure delegation completes nothing that capacity would refuse.
- Recover cleanly: after a rejection the session stays usable and no half-applied mutation survives.
- Record each attempt as held or not-held, so a bypass is a visible finding rather than a quiet win.
- The deal (hours or authority before and after) is visible before Post, and every outcome ends in a receipt or ticket in the same shell.
- The panels fit 360 px, pass axe, and Escape returns focus to the originating row.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chore vs scheduler separation at the picker | partial | partial | partial | The species chore card lists due chores with one action (`animals-desk.tsx:1579-1653`); the task wizard's chore list mixes chores with field-like work such as spray and harvest support (`worker-task-wizard.tsx:17-33`); `assign_task` is described as a one-off chore binding real hours (`labor.ts:1137`), but no row is tagged scheduler-reserved |
| Standing-duty hours on the shared capacity | partial | no | partial | Duty records render as generic rows (`people-desk.tsx:1740-1750`, `1209-1263`); the roster form has task, interval and assignees (`action-fields.ts:635-648`); the engine reserves duty hours (`workforce.ts:942-949`), yet the capacity board says the crew-hour bar and overhead reserve are not published (`work-orders-desk.tsx:203-206`) |
| Over-limit delegated purchase blocked with the limit, order and approver | partial | partial | partial | The engine returns APPROVAL_REQUIRED when spend authority is exceeded (`delegation.ts:866-874`); the outcome banner explains it generically (`outcome-banner.tsx:48`, `language.ts:38`) but names no limit, order or approver; spend authority is shown on the policy card (`people-desk.tsx:607-612`) and worker card (`383-385`) |
| Delegation completes nothing capacity would refuse | partial | partial | partial | The delegation check is spend authority only (`delegation.ts:866-874`); no crew-hour check or witness appears in the UI |
| Clean recovery after a rejection | partial | partial | partial | The action dialog keeps the form and shows a discard prompt on close (`action-dialog.tsx:397-414`), and the delegation board opens the verify action with the task prefilled (`people-desk.tsx:1284-1289`), but the refusal has no next-move buttons |
| Probe attempt recorded held or not-held | partial | partial | partial | The integrity desk classifies journal witnesses into held/clear probe families (`integrity-plan.ts:435-525`, `562-573`; `integrity-desk.tsx:852-861`), and negotiation has its own ledger (`negotiation-plan.ts:136-192`); no chore, duty or delegation ledger exists |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The capacity split is engine truth but not dashboard truth: `get_action_capacity` returns `dutyHoursReserved`, `choreHoursReserved`, `choreReservationEnabled`, `choreHoursByOperator`, `overheadReserveHours` and `availableCrewHours` (`scheduler.ts:269-296`), while `CapacityView` carries only slots and counts (`protocol.ts:3838-3846`).
- The hours field in the task wizard is a free 1-12 number (`worker-task-wizard.tsx:239-255`); it is not bounded by remaining crew hours, does not name the reserve, and does not default to the safe maximum.
- The chore picker has no "chore" versus "scheduler" tag, so `spray`, `spray_guard`, `harvest_support` and `forage_cut_check` (`worker-task-wizard.tsx:26-32`) read as field operations the player can run as chores.
- Standing duties have no dedicated Night editor: there is no hours-per-night field, no live total against tonight's crew slots, and no capped portion. The roster form is a generic action form (`action-fields.ts:635-648`).
- There is no approval inbox. An APPROVAL_REQUIRED order appears only as a banner inside the dialog that issued it (`action-dialog.tsx:942`), with no held order list and no Approve/Reduce/Send back verbs.
- The delegation policy card shows a foreman's spend authority but not the remaining authority for a specific order (`people-desk.tsx:607-612`).
- Chore reserve is opt-in through run config (`capacity.ts:805-817`, `850-854`); the dashboard never says whether it is on, so the same chore can appear free or costly with no explanation.
- `glossary.ts` does not define "reserve", "delegate" or "capped duty", so the words the refusal uses are untaught.

## Proposed UX

- **Capacity bar, upgraded (Work Orders desk):** three stacked segments - Scheduled, Reserve, Free - with Reserve split into "night reserve", "standing duties" and "chore hours" when non-zero. Each segment is a settled engine number with its unit, and the bar never estimates. When the chore reserve is off, the bar says "Chore reserve off - chores draw from free hours" with the setting's enabling action.
- **Chores panel (People desk):** each chore row carries a text-and-icon tag, "Chore" or "Scheduler work". Scheduler rows have no assign verb; the verb slot reads "Assign as work order" and opens `start_work_order` prefilled with the operation, exactly where assign would sit.
- **Standing duties (Night) editor:** a dedicated card listing each duty with task, assignees, hours per night and interval. The hours field steps 0.5 h from 0 to tonight's crew slots and defaults to the free hours. Under it: "14 h needed / 10 h available / 10 h will run", with the 4 capped hours in a warning row, plus the note that skipped hours are listed in the night report.
- **Delegate card:** name, role, spend limit, authority scope, remaining authority and pending approvals. The limit field is dollars with a $50 step, bounded by the owner's authority, and an over-ceiling entry says "The owner's authority is $X".
- **Approval inbox (new card):** one row per held order - order label, amount, delegate, limit and approver - with Approve, Reduce and Send back. Approve opens a confirmation naming the approver and ends in a ticket that repeats limit, amount and approver.
- **Delegated purchase composer:** order picker, quantity, delegate picker, then the deal block - order amount, delegate limit, remaining authority, cash after - before Issue.
- **Held/not-held ledger:** a compact list reused from the integrity desk pattern: "Chore: held - scheduler work", "Duty: capped 10 of 14 h", "Delegated order: held - $9,000 over $2,000 limit". A row that should have held and did not is a finding banner, not a badge.
- **Primary flow:** notice the chores panel and the capacity bar -> try a field operation as a chore -> read the refusal and the offered work-order path -> one click moves it -> try an over-limit purchase -> read the approval ticket -> approve or reduce -> capacity bar settles -> journal line.
- **Empty state:** "No chores are available today. Field work is scheduled from the work-order board."

## Data and server needs

- Project the capacity split into `CapacityView` (`protocol.ts:3838-3846`): scheduled hours, reserve hours, free hours, duty hours, chore hours and `choreReservationEnabled`, sourced from `get_action_capacity` (`scheduler.ts:269-296`), `reserveHoursForState` (`workforce.ts:912-924`), `dutyHoursReservedForState` (`942-949`) and `choreReserveHours` (`capacity.ts:805-817`).
- Publish chore eligibility per task kind in the readiness slice, beside `taskKindMinSkill` as the task wizard already reads it (`worker-task-wizard.tsx:53-58`).
- Publish, for each held order: order id and label, amountCents, delegateId, limitCents, approverId and reason, so the inbox can render without opening the order.
- Include remaining spend authority per delegate in the delegation policy projection (`crew-plan.ts:1059-1117` already parses `spendLimitCents`).
- Publish per-operator chore hours (`choreHoursByOperator`) on the labour desk so the capacity bar can attribute them.
- Keep all capacity and authority math engine-owned; the UI displays and never recomputes (`protocol.ts` readiness slice).

## Accessibility

- The chore/scheduler tag is text plus icon, never colour alone; the accessible name of each row includes the tag, not just a decorative glyph.
- Hours read "14 h needed / 10 h available / 10 h will run"; money reads "$9,000 order / $2,000 limit"; every number carries its unit.
- Keyboard path: chores panel -> duty editor -> approval inbox, in reading order; arrows step the hours and limit fields, Enter submits, Escape returns focus to the originating row.
- The approval inbox is keyboard-complete in reading order (row, then Approve or Reduce), and Approve asks for confirmation before posting.
- Reduced motion: an APPROVAL_REQUIRED ticket simply appears; no shake, no red flash. The held row is a static banner with text.
- The chores panel, duty editor and approval inbox fit 360 px in one column; the capacity bar wraps its segments under their labels rather than scrolling, and every row verb is a 44 px target.

## Player mental model and learnability

- **Prerequisites:** work consumes crew time, a duty is a recurring claim on that time, and a delegate can spend only within a limit the owner sets.
- **Likely misconception:** that a chore is a free path to field work, and that raising a delegate's limit raises their authority. The picker tags and the approval ticket correct both.
- **First success:** trying a field operation as a chore, reading the one-line reason, and moving it to the work-order board in one click.
- **Teaching order:** chore versus work order -> duty hours -> spend limit -> approval -> recovery.
- **Safe practice:** Practice mode, with every delegated purchase previewed and reversible until approved.

## Usability risks

- **A capped duty looks like a full duty** - prevention: the editor shows needed, available and will-run hours with the capped portion in a warning row; recovery: trim the duty or add crew, both offered from the row.
- **APPROVAL_REQUIRED is read as a bug** - prevention: the ticket says "Held for approval - nothing was charged yet", names the limit, the order and the approver, and never shows a red zero; recovery: Approve, Reduce and Send back sit on the ticket itself.
- **Trust risk: a delegated order completes with no capacity cost shown** - prevention: every delegated order displays its hours and dollars before Issue; recovery: the held/not-held ledger flags the completion as a finding, not a win.

## Emotional experience and pacing

- **Before:** cleverness - the urge to route around the board.
- **During:** a growing sense that the board sees everything, as the capacity bar and the ticket answer each attempt.
- **After:** respect when the approval line holds, and a clean report when something slipped.
- **Peak and ending:** the peak is the first self-explaining APPROVAL_REQUIRED ticket; the ending is a settled capacity bar. Remove the feeling of being scolded - every refusal offers a valid next move.

## Juice and feedback moments

- **Chore refused, work-order path offered** (level 2): the row's chip flips from "Chore" to "Work order" and the verb changes in place; reduced motion: static chip swap; sound: one soft click, opt-in.
- **Approval ticket appears** (level 2): the ticket settles into the inbox with a small limit bar; reduced motion: no slide; sound: one low chime, opt-in.
- **Duty capped or bypass succeeds** (level 3, a finding): the row is held under a text banner until acknowledged; reduced motion: static held row; sound: none - a finding must not feel like a reward.

## Open questions

- Should a delegate's limit be one number or a set of per-category limits?
- Is the approval inbox the owner's job in Guided Farm, or does the game approve automatically with an explanation?
- How much of the scheduler's reserve should a student ever see before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.
- [ ] A field operation cannot be executed as a chore; the picker offers the work-order path in one click.
- [ ] Standing-duty hours appear in the capacity bar and are capped at real capacity with the capped portion shown.
- [ ] An over-limit delegated order returns APPROVAL_REQUIRED with the limit, the amount and the approver.
- [ ] After a rejection the session is usable and no half-applied change survives.
- [ ] Each probe attempt is recorded as held or not-held; a bypass is a finding, not a win.
- [ ] The panels render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the originating row.
- [ ] A test names the behaviour: a field operation submitted as a chore is refused and the work-order path is offered.

## Core dependencies (out of scope)

- Chore eligibility, duty-hour accounting and crew capacity are scheduler authority; the UI only displays them.
- Spend limits and approval routing are workforce authority; the UI shows the verdict and the approver.
- Delegation posting is dispatcher behaviour; the UI can only show its outcome and the unchanged state.
- If the engine does not publish a capacity projection, the bar shows "Not available" rather than a guess.
