# Feed-mill receiving destination - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/logistics-01-feed-mill-receiver.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Settlement desk now opens with a destination board that has a real capacity gauge, queue/handling/idle-cost facts and an explicit not-published list (`destination-board.tsx:117-195`), the same board is shared with the haul wizard (`haul-settle-wizard.tsx:188-193`), and delivery rows now show due day, remaining units and next stage (`settlement-desk.tsx:417-449`; `haul-settle-wizard.tsx:215-251`). What has not moved: the board is still one elevator's shared day slots keyed by `slotId`, not per-buyer destinations with receiving bands; the feed mill is never a pinned row; the ranked net matrix still lives only inside `get_elevator_matrix` and never returns to the board; distance is carried but never rendered; and there is no reroute, booking-expiry face, in-dialog receipt or truck/queue card. The load field also remains unbounded in the UI.

## What the prompt asks for

- Show each buyer as its own destination with its own receiving band and free capacity.
- Rank destinations by distance and net revenue, and skip a full receiver instead of stranding a truck.
- Prevent a stale booking from reserving the same capacity twice.
- Make the settlement ticket understandable: gross, freight, deductions, net.
- Keep the queue visible: which truck, where, how long, and what it is waiting for.
- Turn a full receiver into a clear, non-destructive reroute, not a rejection.
- Guided Farm: a haul card when a truck is free and grain is ready, a destination summary, a settlement card in the inbox.
- Manual: More tools > Logistics (view, book, send, cancel), a haul board with a buyer picker, Records > Sales > Tickets.
- AI cockpit: the routing decision - ranked destinations, the chosen one, the reason - and the resulting ticket.
- Control specificity: receiver as a picker of real destinations, load bounded by free capacity, date defaulted to the next open receiving day, units and limits as helper text.
- Feedback: free capacity, distance and net estimate before booking; a one-click reroute if the first choice fills; a receipt with "Post another load" and "Done"; a deal visible before commitment.
- Accessibility: capacity bars with bu numbers, a keyboard-navigable table with a caption, polite status announcements, tabular figures, reduced motion, 360 px stacking, 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One row per buyer with receiving band and free capacity | no | no | no | The board renders `elevator.slots` as receiving days (`destination-board.tsx:24-54,152-168`) from the pooled elevator slice (`haul-plan.ts:154-214`); per-buyer bands are declared not published (`haul-plan.ts:137-141`) |
| Pinned, labelled feed-mill row | no | no | no | The single receiver name is the first elevator crop outlet, falling back to "Elevator" (`destination-board.tsx:56-75,108,154`); no buyer is pinned or selected |
| Rank by distance and net revenue | no | partial | partial | `Rank buyers` opens `get_elevator_matrix` (`destination-board.tsx:169-186`), which returns net per destination with remaining capacity (`logistics.ts:914-932`); the board itself has no ranking and renders no distance (`haul-plan.ts:131-147,209`) |
| Skip a full receiver, never strand a truck | no | partial | partial | Rows carry `Full today` from `availableUnits <= 0` (`haul-plan.ts:123-129,184-196`), but the booking is bushels-based and a haul without a covering booking fails `SLOT_REQUIRED` (`logistics.ts:1069-1087`) |
| Stale booking cannot double-reserve | no | partial | partial | The board subtracts the farm's own reservations (`haul-plan.ts:163-170`); bookings are regex-parsed generic records with status, due day and remaining units (`integrity-plan.ts:296-330`) and listed without an expiry clock or release action (`haul-settle-wizard.tsx:215-251`; `settlement-desk.tsx:417-449`) |
| Readable ticket: gross, freight, deductions, net | no | partial | partial | The estimate has quantity, net quote, gross and handling (`haul-plan.ts:37-76`); the settled waterfall and math check exist after the fact (`settlement-preview.ts:321-338,345-355`) |
| Queue visible: truck, place, wait, why | no | partial | no | Queue-days badge and idle $/h (`destination-board.tsx:124-136`); `haul_load` returns `queuedBu`, `queueWaitHours`, `queueIdleCents` (`logistics.ts:1278-1282`); no truck card, position or ETA |
| Full receiver becomes a reroute | no | no | no | No reroute card; `schedule_delivery` now returns `nextAvailableDay` on `SLOT_FULL` (`logistics.ts:1346-1378`) and the language says book the next slot or split (`language.ts:223-224`), but the UI only shows the error |
| Guided haul card and inbox ticket | no | - | - | The only entry is `Guided haul & settle` inside the Settlement desk (`settlement-desk.tsx:353-366`); no suggestion or inbox card mentions hauling (no `haul` reference in the suggestion/inbox surfaces) |
| AI cockpit shows ranked, chosen, reason | - | - | partial | The decision trace maps `haul_load` to the equipment domain (`decision-trace.ts:61`) and shows no quantities or reasons |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The board is not a buyer board.** Every row is an elevator day slot with a `slotId`, a day, bu free and a farm-booked figure (`destination-board.tsx:24-54`; `haul-plan.ts:173-197`); there is no row per feed mill or elevator with its own band, distance or net, so the prompt's core comparison cannot be made.
- **The best information is locked in a tool.** `get_elevator_matrix` computes ranked destinations with net revenue, basis, premium, discount, drying, transport, queue and remaining capacity (`logistics.ts:833-932`), but the tool result is not projected into the turn context, and the UI's own view type says so (`haul-plan.ts:131-147`).
- **No distance anywhere on the board.** `freightCentsPerKm` is carried in the view (`haul-plan.ts:106,209`) but never rendered; `haul_load` computes `distanceKm` and `freightCents` (`logistics.ts:1088-1090,1276-1277`) and the player cannot see either before booking.
- **No reroute.** When a receiver fills, the player gets `SLOT_FULL` text (`language.ts:223-224`) even though the tool data now carries the next available day (`logistics.ts:1350-1378`); nothing shows an alternative with its extra distance and net difference.
- **Bookings have no expiry face.** `deliveryBookings` derives status, due day and remaining from generic record fields (`integrity-plan.ts:296-330`), and both lists show them as-is (`settlement-desk.tsx:417-449`; `haul-settle-wizard.tsx:215-251`); a stale booking cannot be seen as stale, cancelled or releasing capacity, and no cancel action is offered in the wizard.
- **The send step has no receipt.** `confirm` prefills the generic action and closes the wizard (`haul-settle-wizard.tsx:81-95`); the haul result carries booking, freight, queue and ranked destinations (`logistics.ts:1266-1290`), but no dialog keeps a truck/receiver/bushels/freight/net summary with "Post another load".
- **Quantity is unbounded.** The delivery quantity input is `min=0` with no maximum from free capacity or the lot (`haul-settle-wizard.tsx:201-214`); the engine then rejects over-bookings (`logistics.ts:985-995,1069-1087`).
- **No buyer picker at booking time.** `schedule_delivery` defaults `dest` to `'elevator'` (`logistics.ts:1306-1308`); the wizard prefills lot, crop, quantity, day and ticket but never a labelled destination (`haul-settle-wizard.tsx:84-93`).
- **No truck or queue card.** The wizard shows lot and booking rows only (`haul-settle-wizard.tsx:149-265`); the queue appears as a badge and an hourly cost (`destination-board.tsx:124-136`), not as "1 truck idle, 2 queued, ETA 3 h".
- **The feed-mill fantasy is absent from Guided Farm.** No haul card, suggestion or inbox settlement card exists; the desk is one tab inside the Office dialog (`office-dialog.tsx:175-177,284`).
- **(new) Rows lead with an identifier.** The first element of every receiving row is the raw `slotId` in monospace (`destination-board.tsx:38`), so the player reads a key before a destination.
- **(new) The rank explanation is title-only.** The disabled reason for `Rank buyers` is an HTML `title` (`destination-board.tsx:173-178`) plus a 10 px muted note (`183-185`), unreachable on touch and easy to miss on keyboard.
- **(new) The board truncates silently.** It keeps seven slots by default (`destination-board.tsx:103`; `haul-plan.ts:198`) and three in the wizard (`haul-settle-wizard.tsx:188-190`) with no "more days" affordance, so later receiving days simply vanish from view.

## Proposed UX

- **Destination board as buyer rows** (Settlement > Tickets and the haul wizard's first step): one row per receiver - `Feed mill` pinned first, then elevators - each with accepted commodity, a free/total capacity bar in bu with text (`4,200 of 6,000 bu free`), distance in mi, estimated net (`est.`), and a status chip `Open / Nearly full / Full today / Closed`.
- **Ranking with reasons, in place.** `Rank for this load` reorders the rows and prints one reason line under the chosen row (`Best net after freight` or `Closest with room`); the full matrix opens from a secondary `Compare all` button for players who want the tool's detail.
- **Reroute card.** When the selected receiver is full at confirm time, the dialog stays open and shows two alternatives: `Riverbottom elevator - 12 mi further - net $X lower` with `Reroute` and `Keep waiting`, using the tool's `nextAvailableDay` as the fallback.
- **Booking sheet.** Receiver (picker with `Feed mill - 4,200 bu free - 8 mi`), load (bounded bu, default the truck's load, helper text `up to 4,200 bu free today`), date (default the next open receiving day), then a deal block: capacity before/after, freight estimate, net estimate labelled, and `This takes the last 1,800 bu of the day's slot`.
- **Truck card.** Driver, load, status (`Idle / Queued / Weighing / Unloading`), queue position, ETA, and one next action; the empty state reads `No truck available. Hire a logistics driver or wait for the current haul.`
- **Ticket receipt in the dialog.** After sending: buyer, commodity, bu, moisture, gross, freight, drying/handling, net, `Posted to cash`, plus `Post another load` and `Done`.
- **Guided Farm haul card** when a truck is idle and a lot is ready: `2 loads ready - best today: Feed mill at $0.42/bu net`, with `Route` opening the same board at the receiver step.
- **Inbox settlement card** on delivery: `Ticket #... - 1,200 bu to Feed mill - net $5,040`, with `View ticket` and `Ledger`.
- **AI cockpit route panel.** A compact `Route decision` card: candidate rows with net and queue, the chosen buyer highlighted, and a one-line reason, followed by the settled ticket lines.

## Data and server needs

- Project the `get_elevator_matrix` result into `TurnContext.desks.sales`. The tool already returns `destinations` with net revenue, transport, queue and `remainingCapacityBu` (`logistics.ts:914-932`), plus `remainingCapacityBu` (`903-907`), `receivingDestinations` (`908-911`) and `ticketLines`/`settlementCents` (`912-913`), but the board says it is not projected (`haul-plan.ts:131-147`).
- Publish per-buyer receiving capacity and distance in the elevator view; today the board gets shared slots plus `freightCentsPerKm` and queue cost only (`haul-plan.ts:98-110,154-214`; type alias `desk-views.ts:13`).
- Add a typed delivery-booking view (`id, dest, day, quantity, remaining, status, expiresDay, capacityReleased`) instead of parsing generic records (`integrity-plan.ts:296-330`).
- Expose the canonical destination key and its label together so one receiver is one row, never two aliases; the engine already canonicalises (`logistics.ts:658,1107,1308`).
- Project the haul work order's bounded result (`workOrderId, distanceKm, freightCents, queuedBu, queueWaitHours, rankedDestinations`: `logistics.ts:1266-1290`) into the receipt.
- Keep exact buyer bands, occupancy and the ranking formula server-side; the UI displays them and never recomputes.

## Accessibility

- The receiving list is a react-window `List` with `aria-label="Receiving days"` and `li` rows (`destination-board.tsx:33-37,155-166`); it is not a table and has no row-navigation keys, though the settlement tablist itself does roving tabindex correctly (`settlement-desk.tsx:368-397`, arrow/Home/End at `246-264`).
- Capacity is shown with a `MetricGauge` plus a text sentence (`destination-board.tsx:144-149`), so the bu number is not carried by the bar alone.
- Truck status changes should announce politely via an `aria-live="polite"` region; no such region exists today because there is no truck status.
- Keyboard: Tab into the board, arrows move rows, Enter books, Escape closes the sheet with focus returned to the originating row; the current wizard's rows are buttons reached by Tab only (`haul-settle-wizard.tsx:160-186,220-249`).
- Money, distances and bushels use tabular figures (`destination-board.tsx:40-43,133-136`; `settlement-desk.tsx:422`); reduced motion has no truck animation to stop.
- At 360 px each receiver should become one stacked card (name, bar, distance, net) with Book/Send at least 44 px; the current row only flex-wraps (`destination-board.tsx:36`).

## Player mental model and learnability

- **Prerequisites:** the student knows grain is harvested into a lot, moved by truck, and paid for by a buyer.
- **Likely misconception:** any truck can go anywhere. The board must show a receiver with `Full today - 0 bu free` so "a buyer can say no" is seen, not told.
- **First success:** book the pinned feed mill for one truck, send it, and read a ticket with gross, freight and net.
- **Teaching order:** the waiting truck, the destination board, ranking, booking, delivery, the ticket, then rerouting.
- **Safe practice:** a cancelled booking releases capacity with no charge, and a failed send keeps the load on the truck and names the next step.

## Usability risks

- **Booking a receiver that fills before the truck arrives** - prevention: the booking reserves against that receiver and the chip updates live; recovery: the reroute card names an alternative with its extra distance and net difference.
- **Double-reserving capacity with a stale booking** - prevention: expired bookings read `Expired` and release their slot; recovery: `Book again` starts from current free capacity.
- **Reading the estimate as the ticket** - prevention: the board's net is marked `est.` and the ticket is a separate, settled surface; recovery: the ticket explains each deduction line.
- **Sending an already-assigned truck** - prevention: the truck card shows its active booking; recovery: the error links to that booking.
- **A disabled Book with no visible reason** - prevention: the row keeps its place and states `Closed today` or `0 bu free - reroute`, and the default selection skips it; recovery: the row offers the reroute action.
- **A missing capacity read as zero** - prevention: `capacity not published` with a `Refresh` action instead of `0 bu free`.
- **A booking sheet that traps the player** - prevention: Escape closes with a discard guard, focus returns to the row, and the draft survives on the booking card.

## Emotional experience and pacing

- **Before:** the small pressure of grain ready and a truck idle.
- **During:** focus on the board - who has room, who is close, who pays best.
- **After:** the calm of a clean route and a printed ticket.
- **Peak and ending:** the reroute that saves the load is the peak; the settlement ticket is the ending.

## Juice and feedback moments

- **Destination ranked** (level 1): the chosen row lifts with its reason line; reduced motion: the reason appears as text; sound: none.
- **Truck departs** (level 2): the truck tile travels the lane and the status moves Idle to En route; reduced motion: status text with a static route line; sound: engine hum, opt-in.
- **Ticket posted** (level 2): the net counts up once and the capacity bar drops; reduced motion: final figures with a highlight; sound: none.
- **Receiver full** (level 1): the row reads `Full today - 0 bu free` with a reroute button, never an error tone; reduced motion: same; sound: none.

## Open questions

- Does ranking by net hide the value of a closer but cheaper receiver, and should the player be able to re-rank by distance?
- How many alternative buyers are needed before the reroute card feels like a choice rather than a consolation?
- Is the pinned feed-mill row helpful for the first load and clutter by the fifth?

## Acceptance criteria

- [ ] A student can route a truck to a receiver with room without reading JSON or a tool name.
- [ ] Each buyer's free capacity is visible and matches what the delivery enforces.
- [ ] A full receiver is skipped or rerouted, never silently rejected.
- [ ] A stale booking cannot reserve the same capacity twice.
- [ ] The settlement ticket is readable and appears in the inbox and the ledger.
- [ ] Freight and proceeds post once and NAV counts the lot once.
- [ ] No raw destination key, booking id or lot id appears on the board, the booking sheet or the ticket; ids live only in a disclosure.
- [ ] Every load field is bounded by free capacity, unit-labelled in bu and defaulted to the truck's load.
- [ ] The booking sheet shows capacity before and after, freight and the labelled net estimate before the player commits.
- [ ] Sending a truck ends in an in-dialog receipt with gross, freight and net and a `Post another load` action.
- [ ] A keyboard-only player can rank, book and send, and the board stacks at 360 px with no horizontal overflow.

## Core dependencies (out of scope)

- Exact receiving bands per buyer, competitor occupancy and the ranking formula are engine/catalog truth.
- Freight rates, drying charges and settlement math are server-side.
- The canonical destination key that stops bookings splitting across aliases is engine plumbing; the UI only needs one honest row per real receiver.
