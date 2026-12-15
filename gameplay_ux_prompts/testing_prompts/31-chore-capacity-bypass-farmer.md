# Chore-capacity-bypass farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/31-chore-capacity-bypass-farmer.md`. Focus: the Guided Farm experience of routing work around the scheduler and being shown exactly where authority stops.

## Player fantasy

You are the delegating owner who tries to get field work done "off the books" - as a chore, as a standing night duty, through a delegate with a huge spend limit. The farm should let you feel clever for a moment, then show you the capacity board and the approval line. The fantasy is *authority you can see*: the work you delegate still costs hours and money, and the game says so plainly.

## Goals

- Separate chore-eligible tasks from scheduler-reserved field operations at the picker.
- Show standing-duty hours landing on the same crew capacity as shifts, capped at real capacity.
- Block over-limit delegated purchases with APPROVAL_REQUIRED, naming the limit, the order and the approver.
- Ensure delegation completes nothing that capacity would refuse.
- Recover cleanly: after a rejection the session stays usable and no half-applied mutation survives.
- Record each attempt as held or not-held so a bypass is a visible finding.

## Where it appears

- **Guided Farm:** the Chores panel, the Standing duties (Night) editor, Delegates & spend authority, the Work-order approval inbox, and the Capacity bar.
- **Manual:** the workforce and work-order tool group - brief.
- **AI cockpit:** each delegated call with its approval verdict - brief.

## Core loop

1. **Notice** the chores panel listing chore-eligible tasks, the duty editor's hours against the night's crew slots, and the delegate's spend limit.
2. **Choose** to assign a field operation as a chore, stack a standing duty beyond the hours that exist, or raise a delegate's limit and issue a purchase.
3. **Confirm** in a form that previews the capacity impact and the approval requirement before anything is posted.
4. **See** a refusal card ("This operation is scheduler work, not a chore") or an APPROVAL_REQUIRED ticket, plus a journal line.
5. **Recover** by converting the chore to a work order, trimming the duty hours, or sending the purchase for approval - with the original input preserved.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Assign a chore | Chores panel | Task, worker, day | Chore-eligible work posts; field ops refused with reason |
| Set a standing duty | Standing duties (Night) | Duty, hours, crew | Hours count against capacity; over-capacity is capped |
| Raise a spend limit | Delegates & spend authority | Delegate, limit | Limit changes within the owner's authority |
| Issue a delegated purchase | Work-order composer | Order, delegate | Posts if within limit; otherwise APPROVAL_REQUIRED |
| Approve an order | Approval inbox | Order | Posts with the approver's name |
| Inspect capacity | Capacity bar | - | Scheduled, reserve and free hours |
| Set duty hours | Standing duty editor | Duty picker, hours per night (0 to the night's crew slots, 0.5 h step, default the free hours) | Live total against capacity; the over-capacity portion is capped and highlighted |
| Set a spend limit | Delegates & spend authority | Delegate picker, limit in dollars (0 to the owner's authority, $50 step) | A limit above the owner's authority is refused with the ceiling named |
| Compose a delegated purchase | Work-order composer | Order picker, quantity, delegate picker | The delegate's remaining authority is shown before Issue |

## Screens and panels

- **Chores panel:** task rows tagged "chore" or "scheduler"; scheduler rows show "Assign as work order" instead of an assign verb.
- **Standing duty editor:** duty name, hours per night and crew required, with a live total against the night's crew slots and the over-capacity portion highlighted.
- **Delegate card:** name, role, spend limit, authority scope and the orders pending approval.
- **Approval inbox:** one row per APPROVAL_REQUIRED order with amount, delegate, limit and Approve or Reduce verbs.
- **Capacity bar:** shared with the crew desk, so duties and shifts sit in one stack.
- **Empty state:** "No chores are available today. Field work is scheduled from the work-order board."

## Feedback and consequences

- **Before commitment:** the chore picker names the operation kind; the duty editor shows the hours total against capacity; the purchase composer shows the delegate's remaining authority.
- **After commitment:** journal lines such as "Chore assigned: feeding, 2 h" or "Purchase held: $X exceeds the delegate limit by $Y".
- **Verify in play:** duties appear inside the capacity bar, not beside it.
- **Never hide:** a capped duty and the hours that were dropped, an approval requirement, or a delegated order that completed without consuming capacity - the last is a finding.
- **Deal visible before commitment:** the duty editor shows hours needed, hours available, hours that will run and the resulting capacity left; the purchase composer shows order amount, delegate limit, remaining authority and cash after - before Post. A capacity projection the engine does not publish says "Not available".
- **In-dialog receipt:** an assigned chore ends in a receipt with the hours consumed; an APPROVAL_REQUIRED order ends in a ticket that names the limit, the amount and the approver, with Approve, Reduce and Send back as its next steps.

## Progression and unlocks

- **New player:** one chore and one work order, with the difference explained in a single line.
- **Mid game:** standing duties and the delegate card.
- **Later:** multiple delegates, approval routing, and the full probe ledger of held and not-held attempts.

## Failure and recovery

- "This field operation is scheduler work. Assign it as a work order so it gets a crew slot." -> the work-order composer opens with the operation prefilled.
- "This duty needs 14 crew-hours tonight; 10 are available. It will run capped at 10." -> the hours field highlights the capped portion.
- "The delegate's limit is $2,000; this order is $9,000. Approval is required from the owner." -> Approve, reduce, or send back.
- "This order was not posted. Nothing changed." -> the journal shows the unchanged balances.
- After every rejection the form keeps its values.

## Workers and automation

Standing duties run at Night, so the player sees them as a nightly automation that consumes the same crew the day shift uses. The capacity bar is the one place where chores, duties, shifts and delegated work all appear; a duty that is skipped says which crew were unavailable.

## Accessibility and comfort

- The chore/scheduler tag is text plus icon, never color only.
- Hours read "14 h needed / 10 h available"; money reads "$9,000 order / $2,000 limit".
- The approval inbox is fully keyboard navigable and the Approve action asks for confirmation.
- Reduced motion: no shake on APPROVAL_REQUIRED; the ticket simply appears.
- "Delegate" is explained as "someone you allow to spend on your behalf".
- The chores panel, duty editor and approval inbox fit 360 px in one column - the capacity bar wraps its three segments under their labels instead of scrolling - and every row verb is a 44 px target.
- The approval inbox is keyboard-complete in reading order (row, then Approve or Reduce), the confirmation for Approve returns focus to the row, and the chore/scheduler tag is part of each row's accessible name, not a decorative icon.

## Player mental model and learnability

- **Prerequisites:** work takes crew time, and a delegate spends within a limit you set.
- **Likely misconception:** that a chore is a free way to do field work, and that raising a limit raises authority. The picker tags and the approval ticket correct both.
- **First success:** trying to assign a field operation as a chore, reading the reason, and moving it to the work-order board in one click.
- **Teaching order:** chore vs work order -> duty hours -> spend limit -> approval -> recovery.
- **Safe practice:** Practice mode; every delegated purchase is previewed and reversible until approved.

## Usability risks

- **The chore tag is missed** - prevention: scheduler rows have no assign verb; recovery: "Assign as work order" sits exactly where assign would be.
- **A capped duty looks like a full duty** - prevention: the editor shows needed versus available and the capped hours; recovery: the night report lists what was skipped.
- **APPROVAL_REQUIRED is read as a bug** - prevention: the ticket names the limit, the order and the approver; recovery: the inbox holds the Approve verb.
- **A delegated order completes silently** - prevention: every delegated order shows its capacity cost; recovery: the probe ledger flags it as a finding.
- **The capped hours are read as fully worked** - prevention: the editor shows "14 h needed / 10 h available / 10 h will run" and the night report lists what was skipped; recovery: trim the duty or add crew.
- **An approval-required ticket looks like a failed purchase** - prevention: the ticket says "Held for approval - nothing was charged yet", never a red error with a zero amount; recovery: Approve, Reduce or Send back is offered on the ticket itself.

## Emotional experience and pacing

- **Before:** cleverness, the urge to route around the board.
- **During:** a growing sense that the board sees everything.
- **After:** respect when the approval line holds; a report when something slipped.
- **Peak and ending:** the peak is the first APPROVAL_REQUIRED ticket that explains itself; the ending is a clean capacity bar. Remove the feeling of being scolded - every refusal offers a valid next move.

## Juice and feedback moments

- **Chore refused, work-order path offered** (level 2): the row flips from a chore chip to a work-order chip; reduced motion: static chip; sound: one soft click, opt-in.
- **Approval ticket appears** (level 2): the ticket settles into the inbox with the limit bar; reduced motion: no slide; sound: one low chime, opt-in.
- **Duty capped silently or bypass succeeds** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none.

## Open questions

- Should a delegate's limit be a single number or a per-category set of limits?
- Is the approval inbox the owner's job in Guided Farm, or does the game approve automatically with an explanation?
- How much of the scheduler's reserve should a student ever see?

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
- [ ] Tasks, workers and delegates are pickers with human labels; no tool name, delegate id or JSON appears on the chores panel, duty editor or approval ticket.
- [ ] Duty hours are bounded by the night's crew slots with a unit, the spend limit carries a currency label and a ceiling, and both fields show their default.
- [ ] The duty editor and purchase composer show the deal (hours or authority before and after) before Post, and every outcome - posted, held, capped - ends in a receipt or ticket in the same shell.
- [ ] The panels render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the originating row.
- [ ] A test names the behaviour: a field operation submitted as a chore is refused and the work-order path is offered in one click.

## Core dependencies (out of scope)

- Chore eligibility, duty-hour accounting and crew capacity are scheduler authority; the UI displays them.
- Spend limits and approval routing are workforce authority; the UI shows the verdict and the approver.
- Delegation posting is dispatcher behavior; the UI can only show its outcome and the unchanged state.
- If the engine does not publish a capacity projection, the bar shows "Not available" rather than a guess.
