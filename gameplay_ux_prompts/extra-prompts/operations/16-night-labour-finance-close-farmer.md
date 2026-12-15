# Night-labour-finance-close farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/16-night-labour-finance-close-farmer.md`. Focus: the night close runs in a fixed order - labour, performance, finance - and it fails closed on unreviewed critical work.

## Player fantasy

The night close is a closing ceremony with a strict order. You review the critical work you delegated, the crew's performance is read, and only then does the ledger settle. If something critical is unreviewed, the ceremony pauses and asks you - it never settles payroll behind your back.

## Goals

- **Visible order:** the night-close steps and their sequence are shown, not discovered.
- **Fail closed:** unreviewed critical delegation blocks payroll and scoring instead of silently changing them.
- **Reviewed inputs only:** payroll consumes reviewed delegation outputs.
- **One settlement:** pay settles from reviewed state, once per night.
- **No reorder games:** the fixed order is displayed as fixed, and swapping passes cannot change the result.
- **Honest numbers:** payroll and score deltas are labeled estimate until settled, then reasoned.
- **Learning:** the student learns that delegation still needs review.

## Where it appears

- **Guided Farm:** the Night Close panel - a fixed checklist (Delegation review, Worker performance, Finance close, Payroll), a delegation inbox with critical badges, a payroll preview, and the final ledger for the night.
- **Manual:** the delegation review and payroll tool forms - brief.
- **AI cockpit:** the night pass trace with step order, inputs, blocked state and settled outputs - brief.

## Core loop

1. **Notice** the checklist: which step is active, what is blocked and why.
2. **Choose** a critical delegation to review, approve or reject.
3. **Confirm** the review, which unblocks the next step.
4. **See** performance read, finance settle and payroll post with a reason per line.
5. **Plan** tomorrow's delegation load so the night does not end blocked.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the Night Close | Day Clock / Night desk | - | Ordered checklist with states |
| Review a delegation | Inbox > Item | Approve or reject + note | Item reviewed; the block clears or persists |
| Open the payroll preview | Finance close | - | Estimated lines with their inputs |
| Close the night | Checklist primary | - | Passes run in order; the ledger posts |
| Inspect the ledger | Night receipt | Line | Input, settlement and score reason |
| Inspect a blocked step | Checklist | Step | What is missing and the next valid action |

- Reviewing a delegation is a two-way choice with a note field: Approve or Reject are both visible with equal weight, the note is optional but saved, and the reviewed item keeps its badge change in place.

## Screens and panels

- **Checklist:** four rows with a state icon and text: "Delegation review - 2 critical items", "Worker performance - waiting", "Finance close - waiting", "Payroll - waiting".
- **Delegation inbox:** items with a critical badge, the delegating worker, the task and "Review" or "Reviewed by you".
- **Payroll preview:** estimated lines with a clear "estimate" label and the inputs they depend on.
- **Blocked banner:** "Payroll is waiting on 2 critical reviews. Review them to close the night." with a jump to the first item.
- **Night ledger:** posted lines with the reviewed input, the amount and, for score, the reason for the change.
- **Order note:** "The night close runs in this order: labour, performance, finance. It cannot be reordered."
- **Empty state:** "Nothing to close tonight. The ledger is already settled."

## Feedback and consequences

- **Before commitment:** the checklist shows exactly what will block the close; the payroll preview is labeled an estimate.
- **After commitment:** the ledger posts with settled values and the score delta is explained line by line.
- **Fail-closed:** "Nothing was settled. 2 critical delegations are unreviewed." - the night stays open, it does not half-close.
- **Never hide:** an unreviewed item, an estimate that became a settlement, or a score change without a reason.
- **In-dialog receipt:** closing the night ends on the ledger itself - posted lines with the reviewed input, the amount and the score reason - and a blocked close ends on the fail-closed banner with the count and a jump to the first item, never a silent half-close.
- **Deal visible before commitment:** the payroll preview is labelled an estimate, lists the inputs it depends on and marks which are still unreviewed, so the player sees exactly what would block or change before pressing Close.

## Progression and unlocks

- **New player:** a two-step close (review, payroll) with one delegation.
- **First block:** the fail-closed banner and the critical badge.
- **Mid game:** the performance step and the score reasons.
- **Later:** the full ledger and planning delegation load.

## Failure and recovery

- "Payroll is waiting: 2 critical delegations haven't been reviewed. Review them to finish the night." -> the first item opens.
- "The night close runs in a fixed order - finance can't be moved before labour." -> the checklist shows the order.
- "This delegation was already reviewed." -> the review receipt is shown.
- "The ledger couldn't be fully read. Nothing was posted twice - check the night receipt." -> the step ids are kept.
- A blocked close never posts a partial payroll; the night remains open with its state intact.

## Workers and automation

Delegation is the crew doing work under someone else's authority, and the inbox names the owner and the delegate. Critical items carry the badge because someone's pay or score depends on them. Payroll settles once per crew member, and the ledger attributes each line to reviewed work. Automation can prepare the close, but it cannot review critical work for the player.

## Accessibility and comfort

- Step states are icon plus text ("waiting", "blocked", "done"), never color alone.
- Critical badges are words plus a shape, and the inbox is keyboard-navigable.
- Money uses tabular figures with a currency unit; estimates carry a visible label.
- The checklist is a list with headings, not a canvas.
- Reduced motion: rows check off instantly; the ledger appears without rolling numbers.
- Sound is opt-in: a soft check on review and a quiet ledger stamp on close.
- Keyboard: the checklist is a list of steps, Enter opens the active step, the inbox is a list with per-item Review buttons, and Escape leaves an item and returns focus to it; the close button is reachable without the inbox.
- At 360 px the checklist rows, payroll lines and ledger lines wrap their labels above their amounts with no horizontal overflow, and Review buttons meet the 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student knows delegated work still belongs to the farm.
- **Likely misconception:** "Delegation means I don't have to look at it." The critical badge and the fail-closed banner correct it.
- **First success:** reviewing one critical item and seeing payroll unblock.
- **Teaching order:** checklist order -> critical badge -> review -> unblock -> payroll preview -> settled ledger.
- **Safe practice:** Practice mode; rejecting a delegation is reversible before the close.

## Usability risks

- **Unreviewed critical work settles silently** - prevention: the step blocks and the banner names the count; recovery: the reviews are one click away.
- **The pass order is reorderable in the UI** - prevention: the checklist is read-only and states the fixed order; recovery: a reorder attempt explains why.
- **Payroll consumes unreviewed output** - prevention: the preview marks its inputs and the ledger names the review; recovery: a line can be traced back to its delegation.
- **Trust risk - an estimate is read as settled** - prevention: distinct styling and wording until the ledger posts; recovery: the ledger shows the final value with the reason.
- **A blocked close looks like a disabled button** - prevention: the banner names the count and the first item, and the button reads "Close night - 2 reviews needed"; recovery: the jump action opens the item.
- **A missing payroll line reads as zero pay** - prevention: an uncomputable line shows "not available", never $0, and the ledger does not post until it is known; recovery: the line links to its input.

## Emotional experience and pacing

- **Before:** winding down with a small to-do list.
- **During:** responsible review - short, focused, meaningful.
- **After:** closure when the ledger posts cleanly; alertness when the night asks for a review.
- **Peak and ending:** the peak is clearing the last critical review; the ending is the settled ledger. Remove the fear of an unseen deduction.

## Juice and feedback moments

- **Review cleared** (level 1): the critical badge retires and the next step unlocks; reduced motion: instant state change; sound: one soft check, opt-in.
- **Payroll settles** (level 2): the preview lines become posted lines and the total stops on the settled value; reduced motion: final lines; sound: a short cash-register chime, opt-in.
- **Night closed** (level 2): the checklist seals and the ledger folds into the receipt; reduced motion: static seal; sound: a quiet closing bell, opt-in.

## Open questions

- Who should review critical delegation when the player is absent - an owner, a manager, or nobody?
- Should the score reason be shown per line or only in a night summary?
- How much payroll detail helps a student learn without becoming an accounting lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The night close displays and follows its fixed order: delegation, performance, finance, payroll.
- [ ] Unreviewed critical delegation blocks payroll and scoring rather than changing them.
- [ ] Payroll consumes reviewed delegation outputs and settles once per night.
- [ ] Reordering the pass order cannot change the result, and the UI does not offer a reorder.
- [ ] Estimates are labeled until the ledger posts, and every score change has a reason.
- [ ] No raw step name, pass id or JSON appears on a player surface; the steps read "Delegation review, Worker performance, Finance close, Payroll" and the order note says they are fixed.
- [ ] Money lines carry a currency unit and tabular figures, and the payroll preview is labelled an estimate with its inputs.
- [ ] The blocked close is a fail-closed receipt (nothing settled, N reviews needed, jump to first) rather than a disabled button with no reason.
- [ ] A test names the fail-closed behaviour: with an unreviewed critical delegation, no payroll line posts and the night stays open.

## Core dependencies (out of scope)

- The engine owns the night pass order, delegation review state and finance settlement; the UI displays them and never runs a pass.
- Payroll computation and score changes are engine authority; the ledger reports them.
- Owner work capacity determines what can be reviewed; the inbox reflects the engine's state.
