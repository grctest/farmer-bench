# Haul booking and queue - gameplay UX prompt

> Adapted from `prompts/sales-prompts/31-haul-booking-queue-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Run a tight hauling operation: match trucks to delivery windows, pick the elevator with the shortest line, and never eat a missed-window penalty because you booked blind.

## Goals

- Make delivery capacity a visible, daily resource: slots taken, slots left, queue depth and freight per destination.
- Let the player rank destinations by net return, not just posted price.
- Enforce the daily cap honestly: overbooking is refused with a clear reason.
- Make queue wait real: the truck waits, settlement slips, and the player feels it.
- Make a missed window consequential and recoverable: standing drops, terms change, and the player can win them back.

## Where it appears

- **Guided Farm:** the Elevator card with slot meters; a Haul planner; the delivery calendar; a missed-window notice.
- **Manual:** the delivery booking form, the destination ranking table and the truck assignment panel.
- **AI cockpit:** the model's destination choice, booking, haul and the queue wait it experienced.

## Core loop

1. **Notice** the haul board: destinations with remaining slots, queue, freight and posted price.
2. **Choose** a destination by ranked net and a truck that is free.
3. **Book** a delivery window and confirm the slot is reserved.
4. **Haul** the load and watch the queue: wait time, ticket, settlement.
5. **Recover** from a missed window by rebooking and rebuilding standing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Rank destinations | Haul planner | Crop, quantity | Sorted list by net after freight and wait |
| Book delivery | Elevator card > Book | Destination, day, truck, quantity | Reserves a daily slot |
| Haul load | Booking > Haul | Truck, load | Grain moves; queue wait starts |
| Rebook | Missed window > Rebook | New day | Clears the missed marker after a new slot |
| View standing | Buyer card | - | Standing and how a missed window changed it |

- Booking uses specific controls: destination and truck are pickers from the haul board's own rows (with capacity, driver and availability on each option), the day is a bounded calendar picker limited to open windows, and the quantity is bounded to the load and the remaining daily slots with a unit chip; unavailable trucks stay listed with the reason.

## Screens and panels

- **Haul board:** per-destination cards with slot meter ("3,000 of 5,000 bu left today"), queue depth ("~40 min"), freight estimate and net price per bushel.
- **Delivery calendar:** a week strip of windows with booked, full and expired states.
- **Truck panel:** available trucks, capacity, driver and current assignment.
- **Queue view:** the load in line, estimated wait and its effect on settlement day.
- **Missed-window notice:** the window, the standing hit and a rebook button.
- **Empty state:** "Nothing to haul. Harvest a lot or free up a truck."

## Feedback and consequences

- **Before commitment:** the reserved slot, freight cost, expected wait and net.
- **After commitment:** booking confirmation, queue position and eventual ticket.
- **Warnings:** "Only 1,000 bu left in this destination today", "This window closes in 2 hours", "Missing it lowers your standing by 2".
- **Honesty rule:** the freight and queue shown when ranking are the ones charged and experienced, within the stated estimate range.
- **In-dialog receipt:** a booking ends on a receipt stage in the planner - reserved slot, window, freight, expected wait and net - with "Book another"; a missed window ends on its own notice with the standing change and a "Rebook" action.
- **Deal visible before commitment:** the confirm step shows the reserved bushels, freight, expected wait, net and the window's closing time beside the Book button, before the slot is taken.

## Progression and unlocks

- **New player:** one elevator, one truck, a guided "book, haul, settle" flow.
- **Mid game:** multiple destinations, queue competition and window planning.
- **Later:** multi-truck operations, standing-based priority, and AI cockpit comparison of ranked choices.

## Failure and recovery

- "This destination is full for the day." -> "Rank alternatives" shows the next best.
- "You booked over the daily cap." -> the booking is refused, nothing is reserved.
- "The delivery window was missed." -> "Rebook" and a standing note that explains the hit.
- "Your standing dropped; this buyer offers worse terms." -> "Fulfil the next window on time" to recover.
- A stranded truck is never lost: it returns with the load and can be reassigned.

## Workers and automation

- Hauling is a chore with a driver requirement; the crew panel shows drivers, trucks and any idle pair.
- Automation can auto-rank and book the best net destination, but the player sets the minimum price and the risk tolerance.
- In AI mode the cockpit shows the ranking the model saw and whether it overbooked.

## Accessibility and comfort

- Keyboard path: Elevator > Haul planner > destination > day > Book.
- Slot meters and queue times carry numeric labels.
- Calendar windows use text states, not just tints.
- Tables provide a summary sentence ("Ranked by net: Riverton pays $0.12/bu more after freight").
- Reduced motion disables truck movement animations on the map.
- Keyboard path is complete: the week strip is arrow-key navigable, Enter books the focused window, and Escape closes the planner returning focus to the haul board.
- At 360 px the haul board is a single column of destination cards, the calendar scrolls horizontally only inside its own labelled region with text day labels, and the Book button stays 44 px in a sticky footer.
- Axe is clean (no serious/critical) on the haul board and planner; slot meters expose their numeric value as the accessible name ("3,000 of 5,000 bushels left").

## Player mental model and learnability

- **Prerequisites:** the student has a grain lot, a truck and a driver, and knows deliveries have destinations.
- **Likely misconception:** the highest posted price is the best destination. Freight and queue wait come out of it, so the ranking should be read on net.
- **First success:** rank destinations, book a slot, haul, and see the queue wait and ticket settle - all matching the booking.
- **Teaching order:** haul board, net ranking, booking a window, queue wait, missed window and standing, rebooking.
- **Safe practice:** one elevator and one truck in a guided flow; overbooking is simply refused, so the first mistakes cost nothing but a retry.

## Usability risks

- **Booking on posted price alone** - prevention: the board shows net per bushel beside the headline; recovery: the ranking table explains the freight and wait deductions.
- **Overbooking past the daily cap** - prevention: the slot meter shows remaining bushels; recovery: the booking is refused with a reason and nothing is reserved.
- **Missing a window and losing standing** - prevention: "This window closes in 2 hours" and a standing warning; recovery: "Rebook" and a note on how to rebuild standing.
- **Trusting freight or queue as approximate when they are charged** - prevention: estimates carry a stated range; recovery: the receipt shows the freight actually charged against the estimate.
- **A full window read as still bookable** - prevention: a full day shows "full" with the remaining bushels at 0 and Book disabled with the reason on its face; recovery: "Rank alternatives" offers the next best destination.
- **A missing queue reading read as no wait** - prevention: when the elevator has no queue data the card says "wait unknown", never "~0 min"; recovery: the estimate range is shown after refresh.
- **Estimate dressed as settled** - prevention: queue minutes and freight are marked "(estimate)" until the ticket posts the actual figures.

## Emotional experience and pacing

- **Before:** logistical planning with a puzzle feel.
- **During:** mild time pressure as windows close and queues move.
- **After:** satisfaction when the plan holds and the truck returns empty; a fair sting when a window is missed.
- **Peak and ending:** the queue wait is the peak; the settled ticket and standing update are the ending. Remove chaos: the truck is never lost.

## Juice and feedback moments

- **Slot meter fills** (level 1): the meter animates as a booking reserves bushels; reduced motion: numeric update; sound: none.
- **Queue position moves** (level 2): the queue card advances with an estimated wait; reduced motion: static text; sound: none.
- **Missed window** (level 2): the notice shows the window, the standing hit and a rebook button; reduced motion: static notice; sound: none.
- **Ticket settles** (level 3): the settlement day arrives and the ticket posts; reduced motion: instant ticket; sound: a truck horn, opt-in.

## Open questions

- Do students rank by net if the headline price is still prominent?
- Is the queue wait better felt in minutes or in delayed settlement days?
- Should the first missed window happen by accident or by an unlucky queue?

## Acceptance criteria

- [ ] Remaining daily slots, queue and freight are visible before booking.
- [ ] The daily cap is enforced on both booking and hauling, and an overbook is refused with a reason.
- [ ] The destination ranking is used by the chosen booking and shows net after freight and wait.
- [ ] Queue wait affects when settlement happens and is visible while waiting.
- [ ] A missed window changes standing, and the change is visible on the buyer card.
- [ ] The player can rebook after a miss without losing the load.
- [ ] The booked destination is the one that receives the grain.
- [ ] The result appears in the journal and inbox and links to the booking and ticket.
- [ ] No raw destination id, booking id or JSON appears on the haul board; names, capacity and driver are shown instead.
- [ ] Slot bushels, freight and quantity are bounded, unit-labelled and defaulted from the load; unavailable trucks keep their reason visible.
- [ ] The booking confirm shows slot, window, freight, wait and net before the slot is reserved, and the booking ends on an in-dialog receipt.
- [ ] The planner is axe-clean, has no horizontal overflow at 360 px (the calendar scrolls only inside its own region), and returns focus to the haul board on Escape.
- [ ] A test names the cap behaviour: an overbook is refused and reserves nothing.

## Core dependencies (out of scope)

- Daily elevator caps, queue throughput, freight rates and slot counts are engine and catalog calibration.
- Standing penalties and their effect on terms are marketing-channel rules.
- Truck capacity and driver availability come from machinery and labor systems.
