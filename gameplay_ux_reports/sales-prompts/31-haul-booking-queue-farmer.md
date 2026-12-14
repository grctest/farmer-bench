# Haul booking and queue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/31-haul-booking-queue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Booking, hauling and settling are real authored chores with an engine-enforced daily cap, and the Market already shows elevator queue days, booked capacity, slot free units, freight and queue cost; but there is no haul board with per-destination net ranking, no delivery calendar, no truck panel, no visible missed-window notice, and the delivery bookings themselves are not projected to the client.

## What the prompt asks for

- Delivery capacity as a visible daily resource: slots taken, slots left, queue depth and freight per destination.
- Destinations ranked by net return after freight and wait, not posted price.
- The daily cap enforced honestly: an overbook is refused with a clear reason.
- Queue wait made real: the truck waits, settlement slips, and the player feels it.
- A missed window that is consequential and recoverable: standing drops, terms change, and the player can win them back.
- An Elevator card with slot meters, a Haul planner, a delivery calendar and a missed-window notice.
- A booking form, a destination ranking table and a truck assignment panel in Manual.
- A cockpit view of the model's destination choice, booking, haul and the queue wait it experienced.
- Warnings for remaining slots, a closing window and the standing hit.
- An honesty rule: the freight and queue shown when ranking are the ones charged and experienced, within the stated range.
- Journal/inbox results linked to the booking and the ticket.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Elevator card with slot meters | partial | partial | no | queue, booked/capacity, slots, costs `market-depth.tsx:337-376`; no meter |
| Haul planner with net ranking | partial | partial | no | `get_elevator_matrix` read tool `logistics.ts:798-806`; no ranking table in the UI |
| Book a delivery window | yes | yes | no | `schedule_delivery` action `action-catalog.ts:475-480`, tool `logistics.ts:1306-1400` |
| Haul and watch the queue | partial | partial | no | `haul_load` `logistics.ts:955-1300`; queue shown as days `market-depth.tsx:342` |
| Delivery calendar | no | no | no | no calendar component for deliveries |
| Truck panel (capacity, driver, assignment) | no | no | no | no truck resource in `TurnContext` (`protocol.ts:1191-1219`); machines are generic `machines` |
| Queue view with settlement-day effect | partial | partial | no | `queueDays` `market-depth.tsx:342`; `queueWaitHours` only in the sale result `markets-tool-sell-spot.ts:945-950` |
| Missed-window notice and rebook | no | no | no | notice `DELIVERY_WINDOW_MISSED` is written in `market-system.ts:1060-1067` but `notices` never reaches `TurnContext` (`protocol.ts:1191-1219`) |
| Standing change visible on buyer card | partial | partial | no | score in `market-depth.tsx:276`; no cause, and `deliveryStanding` is dropped `observation.ts:242-247` |
| Overbook refused with reason | partial | partial | no | `SLOT_FULL` with `nextAvailableDay` `logistics.ts:1370-1405`; UI shows a generic code only `language.ts:32-38` |
| Booked destination receives the grain | yes | yes | n/a | engine requires a same-day booking covering the bushels `logistics.ts:958-962`, `1306-1400` |
| Journal/inbox link to booking and ticket | partial | partial | no | inbox tab `journal-panel.tsx:294-342`; booking is not a record, so it cannot be linked |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- No haul board: the elevator block (`market-depth.tsx:337-376`) lists at most six slots with free units and one queue number; there is no per-destination row with remaining bushels, wait, freight and net per bushel side by side.
- No net ranking in the UI: `get_elevator_matrix` is a read-only specialist tool (`logistics.ts:798-806`) whose prose result lands in the inbox; the engine ranks internally in `haul_load` (`logistics.ts:1270-1300`) and `sell_spot` (`markets-tool-sell-spot.ts:310-320`), but the player never sees the table.
- Bookings are invisible to the client: `state.scheduled` is skipped by the record walker (`records.ts:20-32`), and work-order records carry no delivery/remaining fields, so `deliveryBookings(context.records)` (`integrity-plan.ts:303-329`) has little to find and the Settlement desk queue (`settlement-desk.tsx:362-456`) is usually empty.
- The wire drops the useful elevator fields: `operatingHoursPerDay`, `deliverySlots` and `farmBookedUnits` are computed in `observe-views.ts:1500-1530` but not declared in `ElevatorView` (`protocol.ts:738-749`) or copied by `observation.ts:349-363`.
- No delivery calendar and no window-closing warning; the only window date is `dueDay` on a booking row if one ever appears.
- A missed window is silent: the engine lowers standing and posts a cash penalty at night (`market-system.ts:1020-1085`, `DELIVERY_MISS_PENALTY_CENTS_PER_BU` 1003), but the notice is not surfaced and the buyer card shows only a lower score with no cause.
- No truck or driver resource: `haul_load` can bind a machine (`logistics.ts:955-1000`) and the context lists machines (`protocol.ts:1202`), but there is no capacity, driver, or assignment panel anywhere.
- Rebooking is a manual re-entry: the missed booking is removed (`market-system.ts:1069-1071`) with no `Rebook` verb, no standing note, and no pre-filled form.
- The overbook explanation is engine-only: `SLOT_FULL` data has `booked`, `capacityBu` and `nextAvailableDay` (`logistics.ts:1398-1405`), but `language.ts` has no entry and `OutcomeBanner` cannot render the numbers (`outcome-banner.tsx:179-191`).
- No freight range: `ElevatorView` publishes a rate (`freightCentsPerKm`, `protocol.ts:747`) and the result an actual charge, but no estimate band is shown before booking.

## Proposed UX

- **Haul board** (Elevator card, Market): one row per destination - elevator name, `2,400 of 5,000 bu left today` meter with a numeric label, `~40 min queue`, freight `$0.08/bu`, posted price and **net/bu** with a sort toggle. Summary sentence: "Riverton pays $0.12/bu more after freight."
- **Haul planner** (dialog): pick crop and quantity -> ranked table with columns Headline, Freight, Wait cost, Net, Capacity left, and a `Why this ranks first` expander that names each deduction. The chosen row pre-fills the booking form.
- **Delivery calendar**: a week strip of windows with words plus tint - `booked`, `full`, `expired`, `open` - and the selected window's remaining bushels.
- **Booking form**: destination (from the ranking), day, bushels, truck; the confirm returns a booking id, the reserved slot and the expected queue, all shown in a confirmation strip.
- **Queue view** after hauling: the load in line, estimated wait hours, the queue idle cost, and `Settlement expected day 146` with the basis ("queue days + ticket day").
- **Truck panel** (Equipment or Haul planner): each truck with capacity, assigned driver, current assignment, and a free/booked word.
- **Missed-window notice**: a card on the Market and in the journal - "Window missed for Riverton (day 143). Standing -6, $32 penalty. Rebook" - with `Rebook` pre-filled and a note on rebuilding standing.
- **Overbook refusal**: inline "Day 143 is full (5,000 of 5,000 bu booked). Next available day 144." with a `Book day 144` button and nothing reserved.
- **Primary flow**: Elevator -> Haul planner -> rank -> book -> haul -> queue -> ticket -> settle -> standing update.

## Data and server needs

- Project delivery bookings into `TurnContext` (`protocol.ts:1191-1219`): id, destination, due day/year, bushels, status, remaining, ranked buyer - from `state.scheduled` or a bounded summary, since the record walker skips it (`records.ts:20-32`).
- Extend `ElevatorView` (`protocol.ts:738-749`) with `farmBookedUnits`, `operatingHoursPerDay`, `deliverySlots` and per-slot `ownerId`, already computed in `observe-views.ts:1500-1530`.
- Publish the `get_elevator_matrix` ranking as structured data (buyer, headline, basis, premium, freight, queue wait, idle cost, net, capacity left), not prose (`logistics.ts:798-806`).
- Map `DELIVERY_WINDOW_MISSED` notices into `alerts` or a typed journal event with days late, standing delta and penalty cents (`market-system.ts:1060-1085`).
- Add trucks and drivers, or a bounded haul-capacity summary, to the context; today only generic machines exist.
- Include booking id, reserved bushels, queue wait and freight charged in `InboxEntryView.details` (`protocol.ts:1179-1189`).
- Redaction: publish queue totals and capacity left, never competitor identities or internal queue splits.

## Accessibility

- Keyboard path: Elevator -> Haul planner -> Up/Down destinations -> Enter -> day -> Book.
- Slot meters and queue times carry numeric labels; the meter has an `aria-valuetext` like "2,400 of 5,000 bushels left".
- Calendar windows use text states, not tints alone.
- Each table has a summary sentence for screen readers ("Ranked by net: Riverton pays $0.12/bu more after freight").
- Reduced motion disables truck movement and meter animation; values update in place.
- Mode labels stay visible: `Guided Farm` on the board, `Manual` + `Human` on the booking form, `AI` on the cockpit ranking trace.

## Player mental model and learnability

- **Prerequisites:** the student has a grain lot, a truck and a driver, and knows deliveries have destinations.
- **Likely misconception:** the highest posted price is the best destination. Freight and queue wait come out of it, so the ranking must be read on net.
- **First success:** rank destinations, book a slot, haul, and see the queue wait and ticket settle matching the booking.
- **Teaching order:** haul board -> net ranking -> booking a window -> queue wait -> missed window and standing -> rebooking.
- **Safe practice:** one elevator and one truck in a guided flow; overbooking is simply refused, so the first mistakes cost only a retry.

## Usability risks

- **Booking on posted price alone** - prevention: the board shows net per bushel beside the headline; recovery: the ranking table explains each freight and wait deduction.
- **Overbooking past the daily cap** - prevention: the slot meter shows remaining bushels; recovery: the refusal states booked/capacity and offers the next day, reserving nothing.
- **Missing a window and losing standing** - prevention: "This window closes in 2 hours" and a standing warning; recovery: `Rebook` and a note on how to rebuild standing.
- **Trusting freight or queue as approximate when they are charged** - prevention: estimates carry a stated range; recovery: the receipt shows the freight actually charged against the estimate.

## Emotional experience and pacing

- **Before:** logistical planning with a puzzle feel.
- **During:** mild time pressure as windows close and queues move.
- **After:** satisfaction when the plan holds and the truck returns empty; a fair sting when a window is missed.
- **Peak and ending:** the queue wait is the peak; the settled ticket and standing update are the ending. Remove chaos: the truck is never lost.

## Juice and feedback moments

- **Slot meter fills** (level 1): the meter animates as a booking reserves bushels; reduced motion: numeric update; sound: none.
- **Queue position moves** (level 2): the queue card advances with an estimated wait; reduced motion: static text; sound: none.
- **Missed window** (level 2): the notice shows the window, the standing hit, the penalty and a `Rebook` button; reduced motion: static notice; sound: none.
- **Ticket settles** (level 3, first delivered load): the settlement day arrives and the ticket posts; reduced motion: instant ticket; sound: a truck horn, opt-in.

## Open questions

- Do students rank by net if the headline price is still prominent?
- Is the queue wait better felt in minutes or in delayed settlement days?
- Should the first missed window happen by accident or by an unlucky queue?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Remaining daily slots, queue and freight are visible before booking.
- [ ] The daily cap is enforced on booking and hauling, and an overbook is refused with a reason.
- [ ] The destination ranking is used by the booking and shows net after freight and wait.
- [ ] Queue wait affects settlement timing and is visible while waiting.
- [ ] A missed window changes standing, and the change is visible on the buyer card.
- [ ] The player can rebook after a miss without losing the load.
- [ ] The booked destination is the one that receives the grain.
- [ ] The result links to the booking and the ticket from the journal/inbox.

## Core dependencies (out of scope)

- Daily elevator caps, queue throughput, freight rates and slot counts are engine and catalog calibration (`elevator.ts:563-700`).
- Standing penalties and their effect on terms are marketing-channel rules (`direct-channels.ts:199-207`, `market-system.ts:1020-1085`).
- Truck capacity and driver availability come from machinery and labor systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No haul board: the elevator block (`market-depth.tsx:337-376`) lists at most six slots with free units and one queue number; there is no per-destination row with remaining bushels, wait, freight and net per bushel side by side.
  - No net ranking in the UI: `get_elevator_matrix` is a read-only specialist tool (`logistics.ts:798-806`) whose prose result lands in the inbox; the engine ranks internally in `haul_load` (`logistics.ts:1270-1300`) and `sell_spot` (`markets-tool-sell-spot.ts:310-320`), but the player never sees the table.
  - Bookings are invisible to the client: `state.scheduled` is skipped by the record walker (`records.ts:20-32`), and work-order records carry no delivery/remaining fields, so `deliveryBookings(context.records)` (`integrity-plan.ts:303-329`) has little to find and the Settlement desk queue (`settlement-desk.tsx:362-456`) is usually empty.
  - The wire drops the useful elevator fields: `operatingHoursPerDay`, `deliverySlots` and `farmBookedUnits` are computed in `observe-views.ts:1500-1530` but not declared in `ElevatorView` (`protocol.ts:738-749`) or copied by `observation.ts:349-363`.
  - No delivery calendar and no window-closing warning; the only window date is `dueDay` on a booking row if one ever appears.
  - A missed window is silent: the engine lowers standing and posts a cash penalty at night (`market-system.ts:1020-1085`, `DELIVERY_MISS_PENALTY_CENTS_PER_BU` 1003), but the notice is not surfaced and the buyer card shows only a lower score with no cause. - likely addressed - verify (matches delivered: buyer card)
  - No truck or driver resource: `haul_load` can bind a machine (`logistics.ts:955-1000`) and the context lists machines (`protocol.ts:1202`), but there is no capacity, driver, or assignment panel anywhere.
  - Rebooking is a manual re-entry: the missed booking is removed (`market-system.ts:1069-1071`) with no `Rebook` verb, no standing note, and no pre-filled form.
  - The overbook explanation is engine-only: `SLOT_FULL` data has `booked`, `capacityBu` and `nextAvailableDay` (`logistics.ts:1398-1405`), but `language.ts` has no entry and `OutcomeBanner` cannot render the numbers (`outcome-banner.tsx:179-191`).
  - No freight range: `ElevatorView` publishes a rate (`freightCentsPerKm`, `protocol.ts:747`) and the result an actual charge, but no estimate band is shown before booking.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
