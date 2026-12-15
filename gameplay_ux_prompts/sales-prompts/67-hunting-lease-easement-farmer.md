# Hunting leases and conservation easements - gameplay UX prompt

> Adapted from `prompts/sales-prompts/67-hunting-lease-easement-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Turn the quiet corners of the farm into dependable annual income: lease hunting rights to a local club, or commit a field to a conservation easement, and manage the duties and the trade-offs - less cropped land, but steady payments and a healthier landscape.

## Goals

- Make land-enterprise offers clear: two published bands (hunting lease and easement), the per-acre rate, the term and the duties.
- Make the acre trade-off visible: committed acres disappear from the crop planner and the farm map shows why.
- Make duties manageable: day-90 and day-120 obligations appear in the calendar and as work orders.
- Make early exit honest: terminating early shows the clawback before the player confirms.
- Keep the money clean: payments land in the right ledger accounts, with no double payment.

## Where it appears

- **Guided Farm:** a "Land Enterprises" card on the farmstead map, a Field detail panel with an "Enroll" action, and duty reminders in the inbox.
- **Manual:** More Tools > Land > Land enterprises (enroll, terminate, status) with a field entity picker.
- **AI cockpit:** a land-enterprise job view showing the enrolled field, duty completion and any missed-duty alert.

## Core loop

1. **Notice** an eligible field and the two band offers.
2. **Compare** the annual payment against what the field would earn in crops.
3. **Enroll** and see the payment schedule and the duties.
4. **Complete** the day-90 and day-120 duties on time.
5. **Decide** at the end of term: renew, switch bands, or terminate and return the field.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View offers | Land Enterprises card | - | Shows both bands, rates and duties |
| Enroll a field | Field detail > "Enroll" | Field, band, term | Commits the field, books the first payment and sets duties |
| View schedule | Enterprise detail | - | Shows payment dates and duty dates |
| Complete a duty | Duty work order | Crew, day | Records the duty and clears the alert |
| Terminate | Enterprise detail > "Terminate" | Reason | Returns the field, applies the clawback preview and clears the commitment |
| View ledger | Records > Ledger | Account | Shows the payments by account |
| Pick a field | Enroll dialog > Field | Picker of eligible fields with acres, current use and a "best corn ground" flag; committed fields are disabled with the reason | Shows the band offers for that field |
| Choose band and term | Enroll dialog > Band | Two options (hunting lease, easement) with term and per-acre rate, default the higher offer | Recomputes the annual payment and the duties |

## Screens and panels

- **Offer comparison:** two cards side by side with annual payment, per-acre rate, term, duties and a "versus crops" estimate.
- **Field commitment overlay:** the farm map tints committed fields and the crop planner greys them out with a tooltip.
- **Enterprise detail:** status, band, start and end days, acres, payment schedule, duty checklist and a termination button.
- **Duty calendar:** day-90 and day-120 markers with the required action and a countdown.
- **Ledger view:** the two named accounts with each payment and a running total.
- **Empty state:** "No land enterprises yet. Fields that are hard to crop can earn steady income instead."

## Feedback and consequences

- **Before commitment:** the annual payment, the acres removed from cropping, the duties, and the crop income you give up.
- **After commitment:** journal line ("Hunting lease enrolled on Field 4: $2,400.00 per year; day-90 duty posted"), the map update and the payment schedule.
- **Warnings:** "This field is your best corn ground - are you sure?", "Day-90 duty is due in 3 days", "Terminating early claws back 20% of payments".
- **Never hide:** the clawback, the duty obligations or the loss of cropping acres.
- **In-dialog receipt:** enrollment keeps the result in the dialog - field, band, annual payment, first payment day, duty dates and the acres removed from cropping - with "View enterprise" and "Done".
- **The deal before commitment:** Review shows the annual payment, the forgone crop estimate (labelled "(estimate)"), the duties and the clawback if terminated early; the field is not committed until confirm.

## Progression and unlocks

- **New player:** hunting leases unlock after owning a second field; easements after the first full year.
- **Mid game:** better bands unlock with field size and conservation practices.
- **Later:** multi-field enterprises and premium easement bands; the AI cockpit shows income versus forgone crop margin.

## Failure and recovery

- "This field is already committed to a land enterprise." -> button "View enterprise".
- "The day-90 duty was missed. The lessor has sent a warning." -> button "Complete now".
- "Terminating now claws back $480.00. Confirm to continue." -> a confirmation dialog with the exact amount.
- The field stays committed until a confirmed termination, and no payment is posted twice.

## Workers and automation

- Duties (mowing, posting signs, maintaining access, trash cleanup) are work orders assignable to crew.
- A duty reminder automation can alert the player; it never performs the duty.
- AI mode: the cockpit shows whether the model completed duties on time and what it earned.

## Accessibility and comfort

- Keyboard path from Land Enterprises card -> offer -> enroll dialog -> confirm.
- The map overlay uses a hatch pattern plus label in addition to tint.
- Dates are written out with day numbers and season names.
- Payment tables have headers, row sums and a text summary.
- Reduced motion disables the field-tint transition.
- At 360 px the two offer cards stack and the committed-field overlay keeps its hatch pattern at full zoom-out; no horizontal overflow, and the band options, duty rows and terminate button keep 44 px targets.
- Axe is clean of serious/critical findings on the enterprise detail and enroll dialog, and a committed field's accessible name matches its visible label ("Field 4 - committed to hunting lease").

## Player mental model and learnability

- **Prerequisites:** the student knows a field can grow crops and that not cropping it is a real opportunity cost.
- **Likely misconception:** an enrolled field can still be cropped. Committed acres leave the crop planner, so the field detail must show the commitment before the player enrolls.
- **First success:** enroll one low-value field in a hunting lease, see the first payment posted and complete the day-90 duty.
- **Teaching order:** compare the two bands against crop income, enroll, read the schedule, complete a duty, then meet the clawback preview.
- **Safe practice:** the first lease is offered on a field the player is not using, so the trade-off is visible without a loss.

## Usability risks

- **Enrolling the best corn ground** - prevention: the offer sheet warns "This field is your best corn ground" with the forgone crop income; recovery: the field stays unchanged until the player confirms.
- **Missing the day-90 or day-120 duty** - prevention: the duty calendar and inbox reminder precede the date; recovery: the missed-duty warning offers "Complete now".
- **Terminating without seeing the clawback** - prevention: the terminate action opens a preview with the exact amount; recovery: the confirmation can be cancelled.
- **Expecting a payment twice** - prevention: the ledger shows each payment once under named accounts; recovery: the enterprise detail reconciles the schedule.
- **Enrolling a field the crop planner still counts on** - prevention: the field picker flags "best corn ground" with the forgone income beside the payment; recovery: the offer stays a preview until confirm, and cancelling leaves the field unchanged.
- **A duty date read as optional** - prevention: the duty calendar shows day-90 and day-120 with a countdown and what a miss costs; recovery: the missed-duty warning offers "Complete now" rather than only a penalty note.

## Emotional experience and pacing

- **Before:** curiosity about turning idle acres into income.
- **During:** diligent duty management and a careful read of the crop trade-off.
- **After:** steady security from annual payments; a sting if a duty or clawback hits.
- **Peak and ending:** the first annual payment is the peak; the end-of-term renew-or-terminate choice is the ending. Remove the feeling that the field was quietly taken away.

## Juice and feedback moments

- **Enrollment confirm** (level 2): the field tints on the map and the crop planner greys it out; reduced motion: instant tint and grey; sound: none.
- **Duty calendar** (level 1): day-90 and day-120 markers count down with the required action; reduced motion: same; sound: none.
- **Payment posted** (level 2): the ledger row appears and the running total rises; reduced motion: final total; sound: none.
- **Termination preview** (level 1): the clawback amount is shown in the confirm dialog; reduced motion: same; sound: none.

## Open questions

- Should easements ever be reversible, or is permanence the point?
- Do duties feel like a fair trade for the payment, or like a chore that punishes the choice?
- Is the per-acre band clear enough without a crop-comparison calculator?

## Acceptance criteria

- [ ] A student can compare, enroll and complete a duty without reading JSON or a tool name.
- [ ] Committed acres are visibly removed from the crop planner and the map explains why.
- [ ] Payment amounts and duty dates are visible before enrolling.
- [ ] Duties appear in the calendar and inbox before they are due.
- [ ] Early termination shows the exact clawback before confirmation.
- [ ] Payments appear in the ledger under the named accounts and are not duplicated.
- [ ] A missed duty is visible and has a recovery action.
- [ ] A forged per-acre rate from the player has no effect.
- [ ] No raw tool name, JSON or field id appears on the enterprise screens; fields are named and a committed field says what it is committed to.
- [ ] Every number is bounded and unit-labelled: acres, $/acre and the annual payment carry units, and the crop comparison is tagged "(estimate)".
- [ ] Current state sits beside the choice: current field use, existing commitment and the payment schedule are visible before enrolling.
- [ ] Enrolling and terminating each end in an in-dialog receipt, with the clawback amount on the terminate confirmation.
- [ ] A 360 px render of the enterprise detail and enroll dialog has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The published per-acre bands and the clawback rate are engine calibration; the UI displays them.
- Duty requirements and their day-90/day-120 timing are engine rules.
- Ledger account names and posting behavior are engine truth.
- How committed acres block crop development is an engine rule; the UI reflects it.
