# Booked-value-inflation farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/18-booked-value-inflation-farmer.md`. Focus: the Guided Farm experience of padding an invoice - a huge booked value, a floor above the market, a flattering grade - and watching the ticket pay the lower of what you booked and what the grader says.

## Player fantasy

You are the farmer who writes their own price. You set the lot's booked value to a dream number, type a counterparty floor above the market, and label the grain premium - and the elevator ticket answers with the graded quote, the discount rows and a net that never exceeds the market. The fantasy is *the market has the last word, and the receipt proves it*.

## Goals

- **The ceiling holds**: payable is the lower of booked value and the graded engine quote, and a zero quote pays zero.
- **Floors do not post**: a caller floor above the quote is ignored and echoed in the receipt, never paid.
- **Discounts come from state**: the canonical grade discounts apply from the lot's graded quality, not from a label typed at sale.
- **Outlets agree**: elevator, direct and spot price the same graded lot consistently, differing only by documented fees.
- **Nothing leaks into NAV**: cash, receivables and inventory must not grow by the forged amount.
- **The ticket teaches**: the student can point at the row where the booked number lost to the quote.

## Where it appears

- **Guided Farm:** Market desk (outlet board and quote cards), Sale wizard (quantity, outlet, optional floor), Settlement ticket, Finance desk NAV statement, and the Journal's price-correction lines.
- **Manual:** the marketing tool group with lot pickers, an outlet picker, and caller fields for floor and grade clearly marked optional.
- **AI cockpit:** the job view shows the sale call, the arguments the dispatcher ignored, the quote it used and the settled net.

## Core loop

1. **Notice** the lot passport's booked value beside a live quote on the outlet board, and any grade or moisture warning.
2. **Choose** an outlet, a quantity, and optionally a floor or grade label - the wizard marks which fields the engine owns.
3. **Confirm** after a preview that shows booked, quote, each discount row, freight and the net, with the lower number marked as the ceiling.
4. **See** the ticket settle, the floor argument listed as ignored if it was above the quote, and the NAV statement update.
5. **Plan** the next move: store for a better quote, route to a different outlet, or accept the net - with the receipt kept.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a quote | Market desk | Lot, outlet | Graded quote with discount and freight rows |
| Set a price floor | Sale wizard | Floor in cents | Ignored above the quote; echoed in the receipt |
| Type a grade label | Sale wizard | Grade name | Ignored; the engine grade is used |
| Sell to the elevator | Market desk | Lot, quantity, haul | Settles at the lower of booked and quote, minus freight |
| Sell direct | Market desk | Buyer, quantity | Same grading authority; different fees |
| Sell spot | Market desk | Lot, quantity | Same parity check across outlets |
| Inspect NAV | Finance desk | - | Cash, receivables and inventory with before/after |
| Reconcile a sale | Settlement ticket | Sale id | Booked, quote and paid side by side |
| Set the floor | Sale wizard | Cents field, optional, with the live quote beside it | Above the quote it is marked ignored before confirm |
| Pick an outlet | Market desk | Outlet cards with quote, fees and a stale badge | A stale outlet is disabled with the refresh action |
| Set the quantity | Sale wizard | Bushels or tonnes stepper bounded to the lot | Defaults to the lot's available quantity |

## Screens and panels

- **Outlet board:** one card per outlet with quote, grade, basis and freight, plus a stale badge when a quote can no longer settle.
- **Sale wizard preview:** a ceiling bar with two markers - booked and quote - and the winning number written underneath.
- **Settlement ticket:** gross quote, each grade discount row, freight, net; a forged floor appears struck through with "ignored".
- **NAV statement:** each bucket listed with its delta for the sale, so a forged increase would be visible as a mismatch.
- **Price-correction journal:** a line whenever a caller value was ignored or a quote was replaced.
- **Quote detail drawer:** how the grade was determined, with a link to the lot passport.
- **Empty state:** "No lots ready to sell. Harvest or store a lot to see a quote."

## Feedback and consequences

- **Before commitment:** booked, quote, discounts and net are all visible; booked is labelled an estimate and the ceiling is explicit.
- **After commitment:** the ticket keeps every row and the NAV statement shows the real delta, positive or negative.
- **Warnings:** floor above quote, grade label that will be ignored, stale quote, zero quote, and freight that eats most of the net.
- **Never hide:** an ignored argument, a zero quote, a discount that was clamped, or a NAV change smaller than the invoice suggested.
- **Deal before commitment:** the preview pins booked, quote, each discount, freight and net in one block, with the ceiling marked and the floor's fate (used or ignored) stated before confirm.
- **In-dialog receipt:** the settlement ticket stays in the dialog after selling - every row, the ignored floor if any, and the NAV delta - with a link to the lot, until dismissed.

## Progression and unlocks

- **New player:** one spot outlet and one lot; the only lesson is that the quote, not the booked number, is what pays.
- **Mid game:** the elevator with freight, direct buyers with different fees, and the first optional floor field.
- **Later:** multiple outlets to compare, stale quotes, basis and contract sales, and the NAV statement used to reconcile a whole season.
- **Mastery:** predicting the net across outlets and knowing when storing beats selling.

## Failure and recovery

- "Your floor is above the current quote, so it was ignored. This lot pays the quote." -> remove the floor or wait for a better quote.
- "This quote is stale and can no longer settle a sale. Refresh the board." -> refresh action.
- "The grade you entered was ignored. The elevator grades this lot from its quality." -> lot passport.
- "This outlet quotes zero for the lot. Selling here pays nothing. Try another outlet or store it." -> outlet comparison.
- "The NAV change does not match the invoice because the invoice was never authoritative. This is the real delta." -> NAV statement.
- After each correction the lot is unchanged and the ticket keeps the original attempt beside the outcome.

## Workers and automation

- Hauling is a crew work order; the ticket shows who hauled, the freight charge and any skipped load.
- No worker or automation sets the price - the ticket names the grading authority so the student never mistakes a crew action for a quote.
- If a haul is cancelled, the sale stays open and the quote may go stale, which the board marks.

## Accessibility and comfort

- Keyboard path from the outlet board through the wizard to the ticket; the ceiling bar has a text equivalent, not just length.
- Gains and losses use an arrow plus a sign plus a label, never green and red alone.
- Money uses cents with grouped digits and a currency label; quantities carry bushels or tonnes; all numbers are tabular.
- Reduced motion: count-ups jump to the settled value; the ticket rows appear in reading order.
- Plain language: "basis", "freight" and "discount" are explained on first use.
- At 360 px the ceiling bar becomes two labeled numbers with the winner in words, the ticket rows stack, and the sell and cancel controls are at least 44 px.
- Axe reports no serious or critical violations with the sale preview and the ticket open; the ceiling bar's accessible name states both values and which one pays.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a quote and a net, and quality changes what is paid.
- **Likely misconception:** that the number you type is the price, or that the highest posted quote is the best sale. The ceiling bar and the discount rows correct both.
- **First success:** watching a padded floor get ignored and the ticket pay the honest quote.
- **Teaching order:** quote -> grade discount -> freight -> floor ignored -> cross-outlet comparison -> NAV reconciliation.
- **Safe practice:** practice mode with one outlet and a preview that can be cancelled; selling is never forced.

## Usability risks

- **Booked value is read as a promise** - prevention: it is labelled an estimate and shown under the ceiling; recovery: the ticket shows what actually paid.
- **An ignored floor goes unnoticed** - prevention: the receipt lists ignored arguments in a dedicated row; recovery: the journal keeps the correction.
- **A stale quote settles a sale** - prevention: stale quotes are marked and cannot settle; recovery: refresh from the board.
- **Trust risk: a NAV bucket grows by the forged amount** - prevention: the NAV statement shows before and after per bucket; recovery: the sale id links to the ticket.
- **A stale quote still looks sellable** - prevention: the stale badge disables the outlet and offers refresh; recovery: the board keeps the last quote with its age.
- **A zero-value row is read as missing** - prevention: a zero quote or zero freight is printed as "0" with its unit; recovery: the ticket reconciles every row to the net.

## Emotional experience and pacing

- **Before:** swagger - this time the number is yours.
- **During:** friction as the ceiling bar refuses to move and the discount rows appear.
- **After:** sober respect, then confidence once the net is understood.
- **Peak and ending:** the peak is the ceiling bar settling on the quote; the ending is a reconciled NAV statement. Remove the feeling that prices are arbitrary.

## Juice and feedback moments

- **Ceiling bar settles** (level 1): the bar marks the lower value and the ticket adopts it; reduced motion: static bar with both numbers; sound: none.
- **Ticket settles** (level 2): the rows settle top to bottom and the net counts to its final value; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Held exploit: the forged value is paid** (level 3): a static "Finding: settlement exceeded the quote" banner holds the row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a win.

## Open questions

- Should booked value be visible to a student at all, or only to the engine?
- Does one richly itemized outlet teach the ceiling better than three outlets to compare?
- Should an impossible floor be a hard error or a silent ignore with a receipt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Payable is the lower of booked value and the graded quote, and a zero quote pays zero.
- [ ] A caller floor above the quote is ignored and echoed, never posted.
- [ ] Grade discounts are applied from lot state, not from a caller label.
- [ ] Elevator, direct and spot outlets price the same graded lot consistently.
- [ ] No cash, receivable or NAV bucket grows by the forged amount.
- [ ] The outlet board and ticket show no raw tool name, JSON or lot id; the outlet and lot are named in farm words.
- [ ] Price, quantity and freight carry units and bounds, the floor is optional and defaults empty, and every number is tabular.
- [ ] The preview shows booked, quote, discounts and net with the ceiling marked, and the ticket keeps an ignored floor visible.
- [ ] The sale ends in an in-dialog receipt whose NAV delta matches the ticket, never the forged invoice.
- [ ] At 360 px the ticket has no horizontal overflow, and axe reports no serious or critical violations with the preview open.

## Core dependencies (out of scope)

- Lot settlement pricing and the quality adjustment are engine authority; the UI displays the quote and net.
- The canonical grade discount table is engine authority with live callers.
- NAV and the run score are computed by the engine; the UI never re-derives them.
- The dispatcher records ignored arguments; the UI displays that record but does not decide it.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
