# Elevator-matrix farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/30-elevator-matrix-farmer.md`. Focus: the Guided Farm experience of ranking haul destinations and selling grain at the best net price.

## Player fantasy

You are the farmer with the clipboard at the elevator gate: six buyers, one truck, a lot of grain with a moisture number, and a short window to choose. You want to feel the arithmetic click - the bid, the basis, the shrink, the haul - and to walk away knowing you sold at the best net, not the loudest posted price.

## Goals

- **See the whole matrix before hauling:** every eligible buyer with its bid, basis or premium, moisture disposition, drying and shrink, freight, queue wait and remaining receiving capacity - for the actual lot.
- **Rank on net, not headline:** compare delivered net per bushel across destinations and understand why the top posted bid is not always the top net.
- **Book and haul cleanly:** schedule a delivery slot, haul the load to the right elevator, and never orphan or double-book a truck.
- **Settle with a readable ticket:** grade discounts, shrink, drying, dockage, defects and premiums itemized, each marked estimate or settled, reconciling to cash and remaining lot quantity.
- **Keep your standing:** a missed window or a rejected load should change later terms, visibly, not just emit a notice.
- **Know if it paid:** a season view of net-of-haul realized prices versus alternatives, so next year's delivery choices improve.

## Where it appears

- **Guided Farm:** the Market desk with a "Haul day" header, the elevator matrix table, the lot strip, the delivery booking card, the scale ticket and the missed-window tray; the Grain sale wizard for the spot path.
- **Manual:** the logistics and markets tool groups (`schedule_delivery`, `haul_load`, `settle_elevator`, `sell_spot`) - brief here.
- **AI cockpit:** a job view of ranking reads, bookings, hauls and settlements with rejection codes (`SLOT_FULL`, `NOT_AT_ELEVATOR`, `DELIVERY_REQUIRED`) - brief here.

## Core loop

1. **Notice** the Haul day header: lots ready, oldest wet-holding clock, today's open slots, a buyer standing change, a delivery window closing.
2. **Choose** a lot and read the matrix: destinations, bids, net per bushel, queue, freight, capacity.
3. **Confirm** a booking after a preview of freight cost, expected queue wait, and the net range from best to worst destination.
4. **See** the haul land, the queue advance, and the scale ticket with each deduction.
5. **Settle** the lot, watch cash post once, and plan the next load - maybe to a different elevator.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the matrix | Market desk > Matrix | Lot or crop + quantity | Ranked buyer rows with bid, adjustments, freight, queue, capacity, net |
| Schedule a delivery | Booking card | Elevator, day, bushels | Reserves receiving capacity; shows queue position |
| Haul a load | Booking card > Haul | Field or lot, destination, bushels | Activates the delivery work order and posts freight |
| Sell spot with scheduling | Grain sale wizard | Lot, outlet, quantity, schedule haul | Books and settles through the helper path |
| Settle at the elevator | Scale ticket > Settle | Hauled lot | Posts the itemized settlement once |
| Inspect standing | Market desk > Standing | Buyer | Shows reputation and its effect on price and terms |
| Recover a missed window | Missed-window tray | Delivery | Explains penalty, standing effect and the rebooking action |

- Elevator, lot and delivery are pickers from the matrix and lot strip, each with its capacity or bushels inline; bushels are bounded by the lot's remaining quantity and the slot's capacity, and default to the lot's full quantity, and the day defaults to the next open slot.
- The booking form shows current state beside the choice: capacity left at the elevator now, queue hours now, freight per load now - before the player commits.

## Screens and panels

- **Haul day header:** cash, NAV, lots ready with moisture and grade, wet-holding clock, open slots today, next delivery window, standing chip.
- **Elevator matrix:** columns for elevator, bid, basis/premium, moisture disposition, shrink, drying, freight, queue hours, capacity left, net per bushel; sortable by net; the best net is highlighted with the reason ("best net despite the lower bid - 18¢ less shrink").
- **Lot strip:** each lot with crop, bushels, moisture, grade, storage days and a risk badge; clicking selects it for the matrix.
- **Booking card:** destination, day, bushels, freight estimate, queue estimate, confirm button, and a "compare all destinations" link.
- **Scale ticket:** gross weight, moisture, test weight, grade, each discount or premium line with its source, paid bushels, net dollars, and a settled stamp.
- **Missed-window tray:** each missed delivery with the penalty, the standing change and a rebook action.
- **Season view:** realized net per bushel by load, the best alternative that was on the board, and the total haul cost.
- **Empty state:** "No lots ready to haul. Harvest a field or check the storage desk - the matrix ranks buyers once you have grain."

## Feedback and consequences

- **Before commitment:** best and worst net across destinations, freight, expected queue wait, capacity left, moisture disposition, and the bushels that will be paid.
- **After commitment:** slot reserved, haul work order, freight posted, queue position, and on settlement the full ticket plus cash posted once.
- **Warnings:** moisture above the dry target, wet-holding clock, queue longer than the window, slot nearly full, buyer capacity low, missed window.
- **Never hide:** a discount, a dockage, a fee, the difference between posted bid and net, or the reason a lot was rejected at the scale.
- **In-dialog receipt:** a settlement ends on a receipt inside the dialog - each deduction and premium with its source, paid bushels, net dollars, cash posted once, and the lot's remaining bushels - staying until dismissed, with "Haul another load".
- **Deal visible before commitment:** the booking preview shows freight, expected queue wait as a range, capacity left, paid bushels estimate, and net at best and worst destination beside the confirm button.

## Progression and unlocks

- **New player:** one lot, two elevators, one haul - "Compare two elevators" then "Deliver your first load".
- **Mid game:** multiple lots and buyers, moisture disposition, slot booking and queue choice, the first missed window and its standing effect.
- **Later:** the full matrix with specialty and direct outlets for comparison, a season's realized-price review, and a disciplined delivery plan.

## Failure and recovery

- "No receiving capacity left at this elevator today." -> the card lists the alternatives with capacity and net.
- "This lot is not at the elevator; haul it first." -> link to the haul action for that lot.
- "You missed the delivery window; a penalty posted and standing dropped." -> show the amount and the rebook path.
- "The elevator rejected the load: moisture above the limit." -> show the moisture, the limit, and the drying option before hauling again.
- "This lot is already booked on another delivery." -> show the existing booking and a cancel or keep choice.
- Every rejection stays in the journal with the next valid action and preserved load details.

## Workers and automation

- Haul loads are work orders: truck, driver and queue appear on the card; a load without a truck says so.
- Queue wait is engine-simulated and shown as an estimate with a range until the truck actually arrives.
- No automation sells for the player; the cockpit may rank, but the booking and settlement are confirmed.

## Accessibility and comfort

- Keyboard path: Market desk -> lot -> matrix row -> booking card -> confirm; focus trapped and restored.
- No color-only net ranking: rank number, arrow and label ("Best net", "2nd").
- Units everywhere: bu, %, ¢/bu, $/bu, hours, with tabular figures aligned by column.
- The matrix has a card view for narrow screens; the ticket lines are readable one per row.
- Reduced motion turns off queue and count-up animations; values are final.
- 8th-grade copy; "basis", "moisture disposition", "shrink", "dockage" and "test weight" are explained on first use.
- Keyboard: the matrix is a table reachable by arrow keys with Enter opening a buyer's booking, Escape closes with a discard guard, and focus returns to the row; column headers are announced with each cell.
- At 360 px the matrix switches to the card view - one buyer per card with net first, then bid and adjustments - and the ticket lines wrap one per row; no horizontal overflow, and every row action is at least 44 px tall.
- Axe is clean on the Market desk and with the booking card open; rank badges carry a word ("Best net"), and lot controls are named by crop, bushels and moisture, matching the visible strip.

## Player mental model and learnability

- **Prerequisites:** grain is sold by weight and quality; different buyers pay differently; hauling costs money.
- **Likely misconception:** that the highest posted bid is the best sale. The matrix must put the net column next to the bid and explain the gap on the best row; the ticket is the correction.
- **First success:** comparing two elevators for one lot and seeing the net ranking flip against the bid ranking.
- **Teaching order:** lot moisture and grade -> two-elevator comparison -> freight and queue -> booking and hauling -> the scale ticket -> missed window and standing.
- **Safe practice:** practice mode with one small lot; a booking can be inspected before confirming; the matrix can be read without committing.

## Usability risks

- **The posted bid is read as the net** - prevention: the net column is primary, the bid secondary, with a one-line explanation on the best row; recovery: the ticket reconciles.
- **The queue estimate is read as a promise** - prevention: label it an estimate with a range and update it on arrival; recovery: the ticket shows actual waiting time if any.
- **A missed window is only a toast** - prevention: the missed-window tray persists with penalty and standing; recovery: a rebook action.
- **A partially settled lot disappears** - prevention: the lot shows remaining bushels after each settlement; recovery: the lot passport lists all deliveries against it.
- **A rejection code is shown raw** - prevention: `SLOT_FULL`, `NOT_AT_ELEVATOR` and `DELIVERY_REQUIRED` render as plain sentences with the next action, never as codes on a player surface; recovery: the refusal keeps the load details.
- **The queue estimate is read as settled** - prevention: queue hours are labelled an estimate with a range and refreshed on arrival; recovery: the ticket shows actual waiting time.

## Emotional experience and pacing

- **Before:** the morning-of-harvest buzz - trucks, numbers, a decision with money in it.
- **During:** focused comparison and the small tension of the queue; the ticket is the reckoning.
- **After:** satisfaction when the net matches the expectation; a wince when shrink eats more than expected.
- **Peak and ending:** the first ticket you predicted within a dollar is the peak; the season's realized-price view is the ending. Remove the feeling of being at the mercy of the elevator: every line has a source.

## Juice and feedback moments

- **Net ranking settles** (level 1): the best row's net value locks with a quiet highlight and a rank badge; reduced motion: static badge; sound: none.
- **Scale ticket posts** (level 2): the deduction rows settle in order and the net counts to its final value; reduced motion: final numbers; sound: soft elevator bell, opt-in.
- **Delivery window missed** (level 2): a calm amber tray card with the penalty and standing change; reduced motion: static card; sound: one low note, opt-in.
- **First load delivered** (level 3): the lot strip updates, the slot clears and the cash row settles; reduced motion: static final state; sound: quiet truck chime, opt-in.

## Open questions

- How many elevators can a student meaningfully compare before the matrix needs a "top three only" mode?
- Should the moisture disposition be explained before the first wet lot, or discovered at the scale?
- Is standing-best explained by a number or by a named buyer reaction?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The matrix ranks buyers by net for the selected lot, with bid, adjustments, freight, queue and capacity visible.
- [ ] The best-net row explains why it beats a higher posted bid.
- [ ] A booking shows freight, queue estimate and capacity before confirm, and cannot double-book the same lot.
- [ ] The scale ticket itemizes every discount, dockage and premium with its source, and reconciles to paid bushels and cash.
- [ ] Remaining lot bushels are visible after a partial settlement.
- [ ] A missed delivery window shows the penalty and standing effect, and a rebook path.
- [ ] Rejection codes (`SLOT_FULL`, `NOT_AT_ELEVATOR`, `DELIVERY_REQUIRED`) appear as plain-language refusals with the next action.
- [ ] No raw elevator, lot or tool id is shown on the Market desk or the ticket; ids live only in the ticket disclosure.
- [ ] Bushels, day and quantity are bounded, unit-labelled (bu, ¢/bu, $/bu) and defaulted from the lot and slot.
- [ ] The booking card shows freight, queue range and capacity, and settlement ends on an in-dialog receipt with a repeat action.
- [ ] The Market desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the matrix row.
- [ ] A test names the behaviour: the best-net row always explains its rank against the highest posted bid.

## Core dependencies (out of scope)

- Buyer eligibility, engine bids and basis, moisture disposition, shrink, drying, dockage, defect reveals and paid-bushel math are engine authority.
- Queue throughput and wait, receiving capacity, competitor bookings and freight are engine-simulated state.
- Delivery-miss penalties, standing and reputation effects on later price and terms are engine rules.
- Elevator settlement, paid bushels and cash posting are engine settlement; the UI displays them and never recomputes them.
- Any value the engine does not publish (for example a buyer's future bid) keeps an honest unavailable state instead of a UI estimate.
