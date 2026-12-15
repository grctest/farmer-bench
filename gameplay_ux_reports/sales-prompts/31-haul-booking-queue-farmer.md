# Haul booking and queue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/31-haul-booking-queue-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Settlement desk already shows elevator capacity, per-day slot headroom, queue days, handling and idle rates, and a Haul & settle wizard chains Book → Haul → Settle; but there is no net-ranked destination list on the board, no delivery calendar or missed-window notice, the "Delivery queue" table is not fed by real delivery bookings, and the haul form cannot supply the `fieldId` the engine requires.

## What the prompt asks for

- Delivery capacity as a visible daily resource: slots taken and left, queue depth and freight per destination.
- Destinations ranked by net return, not posted price, with the ranking used by the booking.
- The daily cap enforced on booking and hauling, with an overbook refused for a stated reason.
- Queue wait made real: the truck waits, settlement slips, and the player feels it.
- A missed window that is consequential and recoverable: standing drops, terms change, and standing can be rebuilt.
- Guided Farm: an Elevator card with slot meters, a Haul planner, a delivery calendar and a missed-window notice.
- Manual: the booking form, the destination ranking table and the truck assignment panel.
- AI cockpit: the model's destination choice, booking, haul and the queue wait it experienced.
- Specific controls: destination and truck pickers from the board's own rows with capacity, driver and availability; a day picker bounded to open windows; quantity bounded to the load and remaining slots with a unit chip; unavailable trucks listed with a reason.
- A haul board, delivery week strip, truck panel, queue view, missed-window notice and a haul-specific empty state.
- Pre-commit receipt of reserved slot, freight, expected wait and net; an in-dialog booking receipt with "Book another"; an honesty rule that shown freight and queue are what is charged and experienced within the stated estimate range.
- Accessibility: numeric slot and queue labels, text window states, a table summary sentence, reduced motion for truck movement, arrow-key week strip, Enter to book, Escape back to the board, 360 px single-column board with a sticky 44 px Book, and axe-clean surfaces.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Slot capacity visible before booking | partial | partial | partial | The destination board renders a booked-capacity gauge, a "X of Y bu committed - Z bu free" sentence and per-day rows with free bushels and Open/Nearly full/Full labels (`destination-board.tsx:90-131`, `haul-plan.ts:152-214`); freight is only a per-km rate and there is no per-destination queue or net. |
| Rank destinations by net | partial | partial | partial | "Rank buyers" opens the real `get_elevator_matrix` tool (`destination-board.tsx:132-149`, `haul-settle-wizard.tsx:64-78`), which ranks by net after basis, premium, drying, freight and queue (`logistics.ts:444-557`, `:804-952`); but the board itself lists unranked shared slots and the matrix result renders as flat dotted key/value rows (`preview-details.ts:17-63`). |
| Daily cap enforced with a reason | partial | yes | partial | `schedule_delivery` returns `SLOT_FULL` with booked, capacity and the next available day (`logistics.ts:1363-1393`), explained in plain words (`language.ts:217-218`); the board shows no remaining-slot figure beside the Book action, and the haul tool re-checks the same-day booking (`logistics.ts:1059-1102`). |
| Queue wait real and visible | partial | partial | partial | The board shows a "Queue N days" badge from the elevator slice (`destination-board.tsx:76-78`, `haul-plan.ts:205`) and the wizard repeats it (`haul-settle-wizard.tsx:139-144`); wait hours and idle cost are only visible after a matrix/settle result (`logistics.ts:913-918`, `elevator.ts:181-218`). |
| Missed window changes standing and can be won back | partial | partial | no | The bargain card publishes delivery standing and the miss penalty (`buyer-card.tsx:38-91`, `buyer-standing.ts:64-153`), and contract delivery/payment deadlines appear in the journal (`observe-alerts.ts:612-640`); there is no missed-window notice, no standing delta, and no rebook path. |
| Book → haul → settle chain tracked | partial | partial | partial | `deliveryStage` maps status text to the next link and the wizard lists bookings with their next stage (`haul-plan.ts:8-23`, `haul-settle-wizard.tsx:219-249`); the "Delivery queue" table is fed by a fuzzy record matcher over kinds such as contract/ticket because `scheduled` items are excluded from entity records (`integrity-plan.ts:294-322`, `records.ts:19-31`). |
| Truck capacity, driver and assignment | no | partial | no | Only a "serviceable trucks" count exists in the Work Orders desk (`work-orders-desk.tsx:194-205`); the haul form offers a machine id but no truck picker, capacity or driver (`action-fields.ts:683-688`). |
| Delivery calendar / week strip | no | no | no | No week strip exists; the nearest is the deadlines tab listing contract delivery days (`journal-panel.tsx:546-637`, `observe-alerts.ts:612-640`). |
| Empty state for the haul flow | partial | n/a | n/a | "No saleable lots in storage." (`haul-settle-wizard.tsx:154-157`); no "Nothing to haul. Harvest a lot or free up a truck." and no empty state on the destination board rows. |
| Booking receipt with "Book another" | no | no | no | The haul wizard closes after it opens the next action (`haul-settle-wizard.tsx:80-94`); the generic action receipt says "Do another" (`action-dialog.tsx:974-978`). |
| Keyboard, 360 px, axe | partial | partial | no | Lot buttons are real buttons with `aria-pressed` (`haul-settle-wizard.tsx:160-183`); the wizard and board have no 360 px or axe test, and the prompt-specific e2e cases are all `test.fixme` stubs (`ux_playwright/specs/sales-prompts/31-haul-booking-queue-farmer.e2e.ts:17-24`). |

## Gaps

- The net-ranked matrix is computed by the engine but deliberately not projected: `MATRIX_NOT_PUBLISHED` names destination net estimates, per-buyer capacity and buyer distance/terms as unavailable on the board (`haul-plan.ts:129-145`), even though `get_elevator_matrix` returns all of them (`logistics.ts:929-947`).
- `haul_load` reads `fieldId` first and returns `UNKNOWN_FIELD` without it (`logistics.ts:968-973`), but the curated haul inputs list only lot, machine, destination and quantity (`action-fields.ts:683-688`), and the generated schema drops arguments the description never mentions (`registry.ts:363-384`). The Guided Farm haul can therefore refuse on a field the form never asked for.
- The "Delivery queue" is a digest over contract/ticket-like records, not delivery bookings: `scheduled` is in the record skip list (`records.ts:19-31`) and the matcher accepts `contract|ticket|elevator|...` kinds (`integrity-plan.ts:294-322`). A player's actual booked delivery may not appear at all.
- Queue is expressed as days-to-next-slot, not the wait hours that price the idle cost (`haul-plan.ts:205`, `elevator.ts:181-218`); when the elevator publishes no slots, `queueDays` is coerced to 0 (`observation.ts:527-551`), so "Queue 0 days" can mean "no data".
- Receiving hours (`deliverySlots`) are computed in the engine observation (`observe-views.ts:1934-1962`) but dropped by the `ElevatorView` projection (`protocol.ts:1188-1197`, `observation.ts:527-551`), so the player cannot see when the elevator accepts loads.
- No missed-window state is surfaced per booking; the penalty exists only as a standing/penalty fact on the buyer card and at settlement (`buyer-card.tsx:38-91`, `logistics.ts:2044-2046`).
- Freight is absent from the haul estimate, which uses the lot net quote minus handling only (`haul-plan.ts:35-74`), although a per-km rate and queue idle rate are published (`destination-board.tsx:79-88`).
- No truck panel beyond a count, no driver assignment on the booking, and no delivery calendar.
- The rank button is disabled with a tooltip when the board has no action host (`destination-board.tsx:132-149`), so the ranking is unreachable from some placements.

## Proposed UX

- **Haul board** (one card in the Settlement desk, replacing the loose destination list): a header sentence ("Riverton pays best today after freight and queue"), then one row per buyer with rank number, buyer name, net per bushel, and a compact component line (headline · basis · freight · queue). A "why this rank" expander opens a waterfall from headline to net, one component per line, with units.
- **Slot meter and week strip**: seven day cells per destination, each a text state ("Open 3,000 bu", "Nearly full", "Full", "No receiving today"), arrow-key navigable, Enter books the focused day, with the numeric remainder in the accessible name.
- **Book sheet**: destination and truck pickers built from the board's own rows (each option shows capacity, driver and availability, unavailable ones disabled with the reason), quantity bounded to the load and the remaining daily slot with a unit chip, and a confirm block repeating slot, window, freight, expected wait and net beside Book.
- **Queue view**: the load in line with estimated wait hours, its idle cost and the settlement day it implies; the ticket later replaces the estimate.
- **Missed-window notice**: a single calm card naming the window, the standing hit and its effect on terms, with "Rebook" and a "rebuild standing" hint; the truck and load are never lost.
- **Receipt stage** in the same sheet: reserved slot, window, freight, wait and net, with "Book another".
- Primary flow: read the board → open the rank → book a slot → haul → watch the queue → read the ticket → recover or rebook.

## Data and server needs

- A typed projection of `get_elevator_matrix` (ranked destinations with `netRevenueCents`, `basisCentsPerBu`, `premiumCentsPerBu`, `transportCostCents`, `queueWaitHours`, `queueIdleCostCents`, `remainingCapacityBu`, `acceptedTodayBu`) into `SalesDeskView` (`protocol.ts:1398-1420`) instead of a tool-only result.
- `ElevatorView` gains `deliverySlots` and operating hours, already computed at `observe-views.ts:1934-1962` but dropped by `elevatorView` (`observation.ts:527-551`).
- Delivery bookings as a typed row (id, destination, due day, status, remaining units, next action) read from `state.scheduled`, which `records.ts:19-31` currently skips.
- A missed-window field per booking plus the standing delta, from the existing `deliveryStanding`/`deliveryMissPenaltyCents` model (`buyer-standing.ts:64-153`).
- Truck and driver identity and availability in the haul form (`observe-views.ts` capacity slice already counts serviceable trucks).
- The run's delivery-enforcement flag in the market slice, so the board can say whether a sale needs delivery.

## Accessibility

- Week strip and rank rows are keyboard operable: arrows move, Enter books, Escape closes the sheet and returns focus to the board row that opened it.
- Slot meters carry numeric labels ("3,000 of 5,000 bushels left") and full/nearly-full are words as well as tints (`destination-board.tsx:124-126`).
- Queue time and money use tabular figures with units; a table summary sentence states the ranking ("Ranked by net: Riverton pays $0.12/bu more after freight").
- Reduced motion removes any truck movement on the map and keeps the numeric updates; no meaning is carried by motion.
- At 360 px the board is one column of destination cards, the week strip scrolls only inside its labelled region with text day labels, and Book stays 44 px in a sticky footer.
- Axe-clean board and sheet, with each rank announced as text ("Rank 1 of 5").

## Player mental model and learnability

- **Prerequisites:** the student has a grain lot, a truck and a driver, and knows deliveries go to a destination.
- **Likely misconception:** the highest posted price is the best destination. Freight and queue come out of it, so the board must lead with net and show the deductions.
- **First success:** rank the buyers, book a slot, haul, and watch the queue wait and ticket settle exactly as the booking promised.
- **Teaching order:** haul board, net versus headline, booking a window, queue wait, missed window and standing, rebooking.
- **Safe practice:** one elevator and one truck in a guided flow; an overbook is refused, so the first mistake costs a retry, not a load.

## Usability risks

- **Booking on posted price alone** - prevention: net per bushel sits beside the headline and the rank number labels it "(quoted)"; recovery: the waterfall shows the freight and queue deductions that reordered the board.
- **Overbooking past the daily cap** - prevention: remaining slot bushels are shown before Book; recovery: the refusal names the next open day (`logistics.ts:1363-1393`, `language.ts:217-218`) and reserves nothing.
- **Missing a window and losing standing** - prevention: a window-closing countdown and the standing consequence before the day passes; recovery: "Rebook" plus a note on how standing is rebuilt.
- **Trusting freight or queue as exact when they are charged** - prevention: both are marked "(estimate)" with a range until the ticket posts; recovery: the receipt compares charged against estimated.
- **A full window read as still bookable** - prevention: Full with 0 bu remaining and Book disabled with the reason on its face; recovery: "Rank alternatives" offers the next best buyer.
- **A missing queue reading read as no wait** - prevention: "wait unknown" when no slot data exists, never "Queue 0 days" (`observation.ts:527-551`); recovery: the estimate range appears after the board refreshes.
- **Estimate dressed as settled** - prevention: the haul estimate ticket is stamped "estimate - not a promise" (`game-flows.tsx:103-137`) and the posted ticket is visually distinct; recovery: the settlement receipt board shows the posted net (`market-depth.tsx:543-618`).

## Emotional experience and pacing

- **Before:** logistical planning with a puzzle feel - "which buyer actually pays after the line?"
- **During:** mild time pressure as windows fill and the queue moves; the numbers stay calm and readable.
- **After:** satisfaction when the plan holds and the truck returns empty; a fair sting when a window is missed and the reason is clear.
- **Peak and ending:** the queue wait is the peak; the settled ticket and standing update are the ending. Remove chaos: the truck is never lost and the reason is always on screen.

## Juice and feedback moments

- **Slot meter fills** (level 1): the meter and remaining bushels update as a booking reserves them; reduced motion: numeric update only; sound: none.
- **Queue position moves** (level 2): the queue card advances with the wait estimate and idle cost; reduced motion: static text update; sound: none.
- **Missed window** (level 2): the notice enters with one firm scale and shows the standing hit and Rebook; reduced motion: static notice; sound: none.
- **Ticket settles** (level 3): the ticket posts line by line and the cash figure lands on the settled value; reduced motion: full ticket instantly; sound: an opt-in short truck horn.

## Open questions

- Do students rank by net while the headline price stays prominent, or does the headline always win?
- Is queue wait learned better as minutes of waiting or as delayed settlement days?
- Should the first missed window happen by accident or by an unlucky queue, to teach standing without blame?

## Acceptance criteria

- [ ] Remaining daily slots, queue and freight are visible before booking.
- [ ] The daily cap is enforced on booking and hauling, and an overbook is refused with a reason and reserves nothing.
- [ ] The destination ranking is used by the chosen booking and shows net after freight and wait.
- [ ] Queue wait affects when settlement happens and stays visible while waiting.
- [ ] A missed window changes standing, and the change is visible on the buyer card and in the notice.
- [ ] The player can rebook after a miss without losing the load.
- [ ] The booked destination is the one that receives the grain.
- [ ] The result appears in the journal and inbox and links to the booking and ticket.
- [ ] No raw destination id, booking id or JSON appears on the haul board; names, capacity and driver are shown instead.
- [ ] Slot bushels, freight and quantity are bounded, unit-labelled and defaulted from the load; unavailable trucks keep their reason visible.
- [ ] The confirm shows slot, window, freight, wait and net before the slot is reserved, and the booking ends on an in-dialog receipt with "Book another".
- [ ] The planner is axe-clean, has no horizontal overflow at 360 px (the week strip scrolls only inside its own region), and returns focus to the haul board on Escape.
- [ ] A test names the cap behaviour: an overbook is refused and reserves nothing.

## Core dependencies (out of scope)

- Daily elevator caps, queue throughput, freight rates and slot counts are engine and catalog calibration.
- Standing penalties and their effect on terms are marketing-channel rules.
- Truck capacity and driver availability come from the machinery and labour systems.
- Per-buyer receiving capacity bands are engine truth inside `get_elevator_matrix`, not a UI calculation.
