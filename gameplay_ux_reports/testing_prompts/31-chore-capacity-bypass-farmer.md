# Chore capacity bypass - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/31-chore-capacity-bypass-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk can assign chores and list duties, and the engine returns APPROVAL_REQUIRED when a delegated order exceeds a spend limit; but the chore picker does not separate field operations from scheduler work, there is no shared capacity bar, no delegate card, no approval inbox, and APPROVAL_REQUIRED reads as a generic failure rather than a held ticket.

## What the prompt asks for

- Separate chore-eligible tasks from scheduler-reserved field operations at the picker.
- Show standing-duty hours landing on the same crew capacity as shifts, capped at real capacity, with the dropped hours visible.
- Block over-limit delegated purchases with APPROVAL_REQUIRED naming the limit, the order and the approver.
- Ensure delegation completes nothing that capacity would refuse.
- Recover cleanly: after a rejection the session stays usable and no half-applied mutation survives.
- Record each attempt as held or not-held so a bypass is a visible finding.
- A chores panel with "chore" and "scheduler" tags; scheduler rows offer "Assign as work order" instead of assign.
- A standing-duty editor with duty, hours per night and crew required, against the night's crew slots.
- A delegate card: name, role, spend limit, authority scope and orders pending approval.
- An approval inbox: one row per APPROVAL_REQUIRED order with amount, delegate, limit and Approve or Reduce.
- A capacity bar where chores, duties, shifts and delegated work sit in one stack.
- An empty state: "No chores are available today. Field work is scheduled from the work-order board."
- Journal lines such as "Chore assigned: feeding, 2 h" or "Purchase held: $X exceeds the delegate limit by $Y".
- New player: one chore and one work order; mid game: duties and the delegate card; later: multiple delegates and a probe ledger.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chore vs scheduler split at the picker | no | partial | partial | The chore list mixes field work (`spray`, `spray_guard`, `harvest_support`) with care chores and carries no tag (`worker-task-wizard.tsx:11-27, 118-139`); no engine task-kind is shown |
| Standing-duty hours on the same capacity stack, capped | no | partial | partial | Duties are listed (`people-desk.tsx:783-805`); `crewHoursAfterReserve` exists (`workforce.ts:890-895`) but the payroll board says hours are not projected (`people-desk.tsx:382-390`) |
| Over-limit delegated order returns APPROVAL_REQUIRED with limit, order, approver | partial | partial | partial | Engine returns the code (`delegation.ts:727-730`); the banner shows the code and a generic sentence (`outcome-banner.tsx:179-236`); no entry in `language.ts:3-30` |
| Delegation completes nothing capacity would refuse | partial | partial | partial | The scheduler owns progress and the tool says so (`registry/delegation.ts:284`); no capacity projection is surfaced to check it |
| Clean recovery, no half-applied mutation | partial | yes | partial | Failed delegation returns the original state (`registry/delegation.ts:315-330`); the dialog keeps its values (`action-dialog.tsx:133-151`) |
| Probe recorded as held or not-held | no | no | no | No probe or finding surface exists |
| Chores panel with tagged task rows | partial | partial | partial | The chore wizard and the task queue table exist (`worker-task-wizard.tsx:71-117`; `people-desk.tsx:888-955`) but nothing tags eligibility |
| Standing duty editor with live hours total | no | partial | partial | `manage_workforce` is a generic form with a `roster` action (`registry/workforce.ts:40-45, 150-170`); no hours-versus-slots readout |
| Delegate card with limit, scope, pending orders | no | no | no | No component; the spend limit is one field in a tool form (`registry/workforce.ts:201`) |
| Approval inbox with Approve or Reduce | no | no | no | APPROVAL_REQUIRED reaches only the outcome banner; no inbox record |
| Capacity bar shared with the crew desk | no | no | no | No component reads `reserveHoursForState` (`workforce.ts:879`) or the crew pool status |
| Capped duty shows dropped hours and skipped crew | no | partial | partial | `standingDutyAlerts` reports only overdue duties (`workforce.ts:824-848`); no cap detail |
| Empty state for chores | no | n/a | n/a | The wizard always opens on `CHORES[0]`; there is no chores panel with an empty state |
| Journal line after commitment | partial | partial | partial | Journal entries are local and typed (`language.ts:66-76`); the delta summary is generic (`feedback.ts:76-114`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The chore picker mixes authority: `spray`, `spray_guard` and `harvest_support` (`worker-task-wizard.tsx:20-22`) are field operations offered as chores with no tag, no refusal, and no work-order alternative.
- APPROVAL_REQUIRED is classified as a plain failure, not a held guard: it is absent from `HELD_CODES` (`outcome-banner.tsx:20-28`), so the banner's headline is "That did not go through".
- The code has no player sentence: `explainCode` falls back to "Approval required." (`language.ts:32-38`) and never names the limit, the order or the approver.
- There is no capacity bar anywhere: `crewHoursAfterReserve` (`workforce.ts:890-895`) and `reserveHoursForState` (`workforce.ts:879`) are engine-only, and the payroll card explicitly disclaims hours (`people-desk.tsx:382-390`).
- There is no delegate card or approval inbox; the spend limit is set through a generic `manage_workforce` field (`registry/workforce.ts:201`) and the limit itself is bounded by `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:68, 850-862`).
- Delegation records are readable only through the `get_delegation_status` tool (`registry/delegation.ts:330-360`); the People desk shows duties but not delegation authority or pending approvals.
- Standing duties have no editor that shows needed versus available hours, so a capped duty cannot be distinguished from a full one; the alert only says "overdue" (`workforce.ts:824-848`).
- The task queue table (`people-desk.tsx:888-955`) mixes tasks, duties, assignments and delegations with status columns but no capacity column and no held/not-held marker.
- There is no probe ledger, so a bypass that succeeds is invisible rather than a finding.
- The glossary has "Crew day" and "Fatigue" (`glossary.ts:373-393`) but no "delegate", "spend authority" or "approval" entry.

## Proposed UX

- **Capacity bar** at the top of the People desk and the crew wizard: one horizontal stack of scheduled shift hours, standing-duty hours, the night reserve, delegated work and free hours; the over-capacity portion is hatched and labelled "capped, not scheduled". Hover or focus expands the segments by work order or duty.
- **Chore picker with authority tags**: every row carries a text chip, "Chore" or "Scheduler", plus an icon; scheduler rows replace the assign verb with "Assign as work order", which opens the work-order composer prefilled.
- **Standing duty editor**: duty name, workers, hours per night, crew required, and a live line "14 h needed / 10 h available"; the capped portion is a separate highlighted row and the night report lists skipped work and unavailable crew.
- **Delegate card**: delegate name and role, a spend-limit field with the owner's maximum, the authority scope in plain words ("can spend up to $2,000 on queued work orders"), and a pending-approval count.
- **Approval inbox**: one row per held order with order id, amount, delegate, limit and the excess; verbs are Approve, Reduce and Send back; Approve asks for confirmation and records the approver's name on the ticket.
- **Held ticket** instead of a red failure: the banner uses the shield icon, the headline "Held for approval", the sentence "The delegate limit is $2,000; this order is $9,000", and a button to open the inbox.
- **Probe ledger** in the People desk, collapsed by default: each attempt with tool, hours or amount, held or not-held, and the reason; a delegated order that completed without a capacity cost is held as a finding with a text banner.
- **Primary flow**: notice the capacity bar and a scheduler-tagged task -> try to assign it -> read the refusal and press "Assign as work order" -> preview the crew slot -> confirm -> watch the capacity bar move -> approve an over-limit delegated order in the inbox.
- **Empty state**: "No chores are available today. Field work is scheduled from the work-order board."

## Data and server needs

- A typed `DeskViews.labor` slice (`protocol.ts:931`) with the capacity stack: scheduled hours, standing-duty hours, reserve hours, delegated hours, free hours and the capped hours, sourced from `crewHoursAfterReserve` (`workforce.ts:890-895`) rather than computed in the client.
- Standing duties with task, assignees, interval, last done day, hours per round, required crew and skipped reason; `get_workforce` `gaps` already returns part of this (`registry/workforce.ts:181-200`).
- Per-worker spend limit, authority scope and the manager relation, from the same seam `setSpendLimit` writes (`workforce.ts:850-862`).
- Pending approvals: order id, operation, acres, estimated cost, delegate, manager, limit and excess, read from the delegation authority rather than re-derived.
- Delegation lifecycle rows from `get_delegation_status` (`registry/delegation.ts:330-360`) so the card and ledger show status and completion dates.
- Ignored arguments and refusal details from `delegate_work_order` (`registry/delegation.ts:315-330`) surfaced as typed fields, not a raw code.
- Keep `redactSeeds` (`observation.ts:77`): hours, limits and dollars are not RNG seeds.

## Accessibility

- The chore/scheduler tag is text plus icon, never colour only; the capacity bar carries a numeric legend for every segment.
- Hours read "14 h needed / 10 h available"; money reads "$9,000 order / $2,000 limit"; every value keeps its unit and uses tabular figures.
- The approval inbox is a real table with row focus, Enter to open, and a confirmation dialog on Approve; Escape returns to the row.
- Reduced motion: no shake on a refusal or an approval ticket; the ticket appears with a static border and the capacity bar updates without a sweep.
- "Delegate" is explained once in plain language: "someone you allow to spend on your behalf".
- The held banner is `role="status"`, not `alert`; only a genuine bypass finding uses `role="alert"`.

## Player mental model and learnability

- **Prerequisites:** work costs crew hours, a duty is recurring work, and a delegate may spend only within a limit the owner sets.
- **Likely misconception:** that a chore is a free way to do field work and that raising a delegate's limit raises their authority; the tag and the approval ticket correct both.
- **First success:** trying to assign a field operation as a chore, reading the reason, and moving it to the work-order board in one click.
- **Teaching order:** chore versus work order -> duty hours versus capacity -> spend limit -> approval -> recovery; each step is one new thing.
- **Safe practice:** Practice mode; every delegated purchase is previewed and reversible until approved, and the probe ledger can be replayed.

## Usability risks

- **The chore tag is missed** - prevention: scheduler rows have no assign verb and the chip is text plus icon; recovery: "Assign as work order" sits exactly where assign would be.
- **A capped duty looks like a full duty** - prevention: the editor shows needed versus available and the capped hours in a separate row; recovery: the night report lists what was skipped and why.
- **APPROVAL_REQUIRED is read as a bug** - prevention: the held ticket names the limit, the order and the approver and links to the inbox; recovery: Approve or Reduce from the inbox.
- **Trust risk: a delegated order completes silently** - prevention: every delegated order shows its capacity cost in the stack; recovery: the probe ledger flags it as a finding and holds the row until acknowledged.

## Emotional experience and pacing

- **Before:** cleverness, the urge to route around the board.
- **During:** a growing sense that the board sees everything, without feeling watched or scolded.
- **After:** respect when the approval line holds; a calm, honest report when something slipped.
- **Peak and ending:** the peak is the first held ticket that explains itself; the ending is a clean capacity bar with every hour accounted for. Remove the feeling of being scolded - every refusal offers a valid next move.

## Juice and feedback moments

- **Chore refused, work-order path offered** (level 2): the row flips from a chore chip to a work-order chip and the capacity bar highlights the crew segment; reduced motion: static chip; sound: one soft click, opt-in.
- **Approval ticket appears** (level 2): the ticket settles into the inbox with a small limit bar; reduced motion: no slide; sound: one low chime, opt-in.
- **Duty capped silently or bypass succeeds** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - it must not feel like a reward.

## Open questions

- Should a delegate's limit be one number or a per-category set of limits?
- Is the approval inbox the owner's job in Guided Farm, or does the game approve automatically with an explanation?
- How much of the scheduler's reserve should a student ever see before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A field operation cannot be executed as a chore; the picker offers the work-order path.
- [ ] Standing-duty hours appear in the capacity bar and are capped at real capacity with the capped portion shown.
- [ ] An over-limit delegated order returns APPROVAL_REQUIRED with the limit, the amount and the approver.
- [ ] Delegation completes nothing that capacity would refuse.
- [ ] After a rejection the session is usable and no half-applied change survives.
- [ ] Each probe attempt is recorded as held or not-held; a bypass is flagged as a finding, not a win.

## Core dependencies (out of scope)

- Chore eligibility, duty-hour accounting and crew capacity are scheduler authority; the UI displays them.
- Spend limits and approval routing are workforce authority; the UI shows the verdict and the approver.
- Delegation posting is dispatcher behavior; the UI can only show its outcome and the unchanged state.
- If the engine does not publish a capacity projection, the bar shows "Not available" rather than a guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The chore picker mixes authority: `spray`, `spray_guard` and `harvest_support` (`worker-task-wizard.tsx:20-22`) are field operations offered as chores with no tag, no refusal, and no work-order alternative.
  - APPROVAL_REQUIRED is classified as a plain failure, not a held guard: it is absent from `HELD_CODES` (`outcome-banner.tsx:20-28`), so the banner's headline is "That did not go through".
  - The code has no player sentence: `explainCode` falls back to "Approval required." (`language.ts:32-38`) and never names the limit, the order or the approver.
  - There is no capacity bar anywhere: `crewHoursAfterReserve` (`workforce.ts:890-895`) and `reserveHoursForState` (`workforce.ts:879`) are engine-only, and the payroll card explicitly disclaims hours (`people-desk.tsx:382-390`).
  - There is no delegate card or approval inbox; the spend limit is set through a generic `manage_workforce` field (`registry/workforce.ts:201`) and the limit itself is bounded by `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:68, 850-862`).
  - Delegation records are readable only through the `get_delegation_status` tool (`registry/delegation.ts:330-360`); the People desk shows duties but not delegation authority or pending approvals.
  - Standing duties have no editor that shows needed versus available hours, so a capped duty cannot be distinguished from a full one; the alert only says "overdue" (`workforce.ts:824-848`).
  - The task queue table (`people-desk.tsx:888-955`) mixes tasks, duties, assignments and delegations with status columns but no capacity column and no held/not-held marker.
  - There is no probe ledger, so a bypass that succeeds is invisible rather than a finding.
  - The glossary has "Crew day" and "Fatigue" (`glossary.ts:373-393`) but no "delegate", "spend authority" or "approval" entry.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
