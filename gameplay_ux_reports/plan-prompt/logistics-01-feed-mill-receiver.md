# Feed-mill receiving destination - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/logistics-01-feed-mill-receiver.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Settlement desk has a real destination board, a haul-and-settle wizard and an estimate ticket, but the board shows one elevator's shared day slots rather than per-buyer destinations with receiving bands, the feed mill is never a pinned row, the ranked net matrix lives only inside `get_elevator_matrix` and never returns to the board, and there is no reroute flow or in-dialog receipt for a booking.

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
| One row per buyer with receiving band and free capacity | no | no | no | The board renders `elevator.slots` keyed by `slotId` (`destination-board.tsx:107-129`) from one pooled `ElevatorView` (`protocol.ts:1221-1230`); per-buyer bands are declared not published (`haul-plan.ts:136-139`) |
| Pinned, labelled feed-mill row | no | no | no | The single receiver name comes from the first crop outlet (`destination-board.tsx:16-31`); no buyer is pinned or selected |
| Rank by distance and net revenue | no | partial | partial | `Rank buyers` opens `get_elevator_matrix` (`destination-board.tsx:132-149`), which returns net per destination (`logistics.ts:929-947`); the board itself has no ranking |
| Skip a full receiver, never strand a truck | no | partial | partial | Rows carry `Full today` from `availableUnits <= 0` (`haul-plan.ts:121-127`), but booking is bushels-based and fails with `SLOT_REQUIRED` (`logistics.ts:1090-1102`) |
| Stale booking cannot double-reserve | no | partial | partial | The board subtracts the farm's own reservations (`haul-plan.ts:161-169`); the booking list shows a status string only (`haul-settle-wizard.tsx:219-249`) with no expiry clock or release |
| Readable ticket: gross, freight, deductions, net | no | partial | partial | Estimate rows are quantity, net quote, gross and handling (`haul-plan.ts:47-63`); the settled waterfall and math check exist after the fact (`settlement-preview.ts:292-346`) |
| Queue visible: truck, place, wait, why | no | partial | no | Queue days badge and idle $/h (`destination-board.tsx:76-88`); `haul_load` reports `queuedBu`, `queueWaitHours` (`logistics.ts:1292-1294`); no truck card, position or ETA |
| Full receiver becomes a reroute | no | no | no | No reroute card; `SLOT_FULL` only names the next open day (`language.ts:218-219`, `logistics.ts:1317`) |
| Guided haul card and inbox ticket | no | - | - | The only entry is `Guided haul & settle` inside the Settlement desk (`settlement-desk.tsx:330-343`); no suggestion or inbox card exists for hauling |
| AI cockpit shows ranked, chosen, reason | - | - | partial | The decision trace maps `haul_load` to the equipment domain (`decision-trace.ts:59`) and shows no quantities or reasons |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The board is not a buyer board.** Every row is an elevator day slot with a `slotId`, a day and bu free (`destination-board.tsx:113-118`); there is no row per feed mill or elevator with its own band, distance or net, so the prompt's core comparison cannot be made.
- **The best information is locked in a tool.** `get_elevator_matrix` computes ranked destinations, basis, premium, drying, transport, queue cost and remaining capacity (`logistics.ts:929-947`), but the tool result is not projected into the turn context, so the UI's own view type marks it not published (`haul-plan.ts:129-145`).
- **No distance anywhere on the board.** `freightCentsPerKm` is carried in the view (`haul-plan.ts:104,209`) but never rendered; the player cannot see how far a receiver is before booking.
- **No reroute.** When a receiver fills, the player gets `SLOT_FULL` text and must restart; nothing shows an alternative with its extra distance and net difference (`language.ts:218-219`).
- **Bookings have no expiry face.** `deliveryBookings` reads `status`, `dueDay` and `remainingUnits` from generic records (`integrity-plan.ts:304-328`), and the wizard prints `next: {stage}`; a stale booking cannot be seen as stale, cancelled, or releasing capacity from the UI.
- **The send step has no receipt.** Confirm closes the wizard and opens the generic action form (`haul-settle-wizard.tsx:80-94`); the action dialog does have preview and receipt stages (`action-dialog.tsx:86,428-457`), but the haul flow does not keep the truck/receiver/bushels/freight/net summary the prompt asks for.
- **Quantity is unbounded.** The delivery quantity input is `min=0` with no maximum from free capacity or the lot (`haul-settle-wizard.tsx:200-213`); the engine then rejects over-bookings (`logistics.ts:1000-1010`).
- **No buyer picker at booking time.** `schedule_delivery` defaults `dest` to `'elevator'` (`logistics.ts:1320-1322`); the wizard books through a generic form field, not a labelled destination choice.
- **No truck or queue card.** The wizard shows lot and booking rows only (`haul-settle-wizard.tsx:149-265`); there is no "1 truck idle, 2 queued, ETA 3 h" summary.
- **The feed-mill fantasy is absent from Guided Farm.** No haul card, suggestion or inbox settlement card exists; the desk is one tab in the Office dialog (`office-dialog.tsx:163-167,272`).

## Proposed UX

- **Destination board as buyer rows** (Settlement > Tickets and the haul wizard's first step): one row per receiver - `Feed mill` pinned first with a `🏭` glyph, then elevators - each with accepted commodity, a free/total capacity bar in bu with text (`4,200 of 6,000 bu free`), distance in mi, estimated net (`est.`), and a status chip `Open / Nearly full / Full today / Closed`.
- **Ranking with reasons, in place.** `Rank for this load` reorders the rows and prints one reason line under the chosen row (`Best net after freight` or `Closest with room`); the full matrix opens from a secondary `Compare all` button for players who want the tool's detail.
- **Reroute card.** When the selected receiver is full at confirm time, the dialog stays open and shows two alternatives: `Riverbottom elevator - 12 mi further - net $X lower` with `Reroute` and `Keep waiting`.
- **Booking sheet.** Receiver (picker with `Feed mill - 4,200 bu free - 8 mi`), load (bounded bu, default the truck's load, helper text `up to 4,200 bu free today`), date (default the next open receiving day), then a deal block: capacity before/after, freight estimate, net estimate labelled, and `This takes the last 1,800 bu of the day's slot`.
- **Truck card.** Driver, load, status (`Idle / Queued / Weighing / Unloading`), queue position, ETA, and one next action; the empty state reads `No truck available. Hire a logistics driver or wait for the current haul.`
- **Ticket receipt in the dialog.** After sending: buyer, commodity, bu, moisture, gross, freight, drying/handling, net, `Posted to cash`, plus `Post another load` and `Done`.
- **Guided Farm haul card** when a truck is idle and a lot is ready: `2 loads ready - best today: Feed mill at $0.42/bu net`, with `Route` opening the same board at the receiver step.
- **Inbox settlement card** on delivery: `Ticket #... - 1,200 bu to Feed mill - net $5,040`, with `View ticket` and `Ledger`.
- **AI cockpit route panel.** A compact `Route decision` card: candidate rows with net and queue, the chosen buyer highlighted, and a one-line reason, followed by the settled ticket lines.

## Data and server needs

- Project the `get_elevator_matrix` result (destinations, remaining capacity, transport cost, queue wait/idle cost, ticket lines) into `TurnContext.desks.sales` so the board can render it without opening a tool.
- Publish per-buyer receiving capacity and distance in `ElevatorView`; today only pooled slots and `freightCentsPerKm` exist (`protocol.ts:1221-1230`).
- Add a typed delivery-booking view (`id, dest, day, quantity, remaining, status, expiresDay, capacityReleased`) instead of parsing generic records (`integrity-plan.ts:304-328`).
- Expose the canonical destination key and its label together so one receiver is one row, never two aliases (`logistics.ts:1070-1083`).
- The haul work order should return the ticket and freight lines in a bounded result shape the receipt can read.
- Keep exact buyer bands, occupancy and the ranking formula server-side; the UI displays them and never recomputes.

## Accessibility

- The receiving list needs a real table or a list with a caption; today it is a bare `ul` (`destination-board.tsx:107-129`) while the settlement tablist already does roving tabindex correctly (`settlement-desk.tsx:345-374`).
- Capacity bars must keep a bu number and a word; `MetricGauge` already emits `aria-valuetext` (`game-ui.tsx:188-195`), so reuse it for each receiver row.
- Truck status changes should announce politely via an `aria-live="polite"` region, not steal focus.
- Keyboard: Tab into the board, arrows move rows, Enter books, Escape closes the sheet with focus returned to the originating row; the current wizard's buttons are Tab-only.
- Money, distances and bushels use tabular figures with units; reduced motion stops the truck lane animation while the status text still changes.
- At 360 px each receiver becomes one stacked card (name, bar, distance, net) with Book/Send at least 44 px.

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
