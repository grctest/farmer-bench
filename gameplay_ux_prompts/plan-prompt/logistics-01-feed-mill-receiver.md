# Feed-mill receiving destination - gameplay UX prompt

> Adapted from `prompts/plan-prompt/logistics-01-feed-mill-receiver.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the dispatcher at the scale house. The feed mill can only take so much grain a day, and you have a second truck waiting. You feel the little thrill of a clean route: the truck that would have idled instead rolls into a receiver with room, the ticket prints, and the freight is worth it.

## Goals

- Show each buyer as its own destination with its own receiving band and free capacity.
- Rank destinations by distance and net revenue, and skip a full receiver instead of stranding a truck.
- Prevent a stale booking from reserving the same capacity twice.
- Make the settlement ticket understandable: gross, freight, deductions, net.
- Keep the queue visible: which truck, where, how long, and what it is waiting for.
- Turn a full receiver into a clear, non-destructive reroute, not a rejection.

## Where it appears

- **Guided Farm:** a haul card when a truck is free and grain is ready; a destination summary on the map or logistics panel; a settlement card in the inbox.
- **Manual:** More Tools index > Logistics (view destinations, book a slot, send a truck, cancel a booking); the haul board with a buyer picker; Records directory > Sales > Tickets.
- **AI cockpit:** the routing decision - ranked destinations, the chosen one, the reason - and the resulting ticket.

## Core loop

1. **Notice** grain is ready and a truck is idle.
2. **Open** the destination board: who has room, who is close, who pays best.
3. **Choose** a receiver and book a delivery slot.
4. **Send** the truck and watch it queue, deliver and unload.
5. **Read** the ticket and the cash line.
6. **Repeat** with the next truck - and reroute if the first receiver fills.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View destinations | Haul card > Destinations | - | Rows with free capacity, distance, estimate |
| Rank for a load | Destination board | Commodity, truck | Suggested order with reasons |
| Book a slot | Destination row > Book | Date, load | Slot reserved against that receiver |
| Send truck | Truck card > Send | Booking | Truck en route; status updates |
| Cancel a booking | Booking card | Reason | Capacity released; no charge |
| View ticket | Inbox or Records | - | Gross, freight, deductions, net |

- **Control specificity:** the receiver is a picker of real destinations, never a typed key; the load is a bounded whole number of bu (minimum 1, maximum the receiver's free capacity for that commodity, step 1, default the truck's current load); the delivery date defaults to the next open receiving day.
- **Bounds, units and defaults:** every field shows its unit (bu, $, mi) and its limit as helper text ("up to 4,200 bu free today"), and an out-of-band load is clamped on blur with a sentence, not silently accepted.
- **Picker over id:** truck, receiver, commodity and booking are chosen from the farm's own lists with a human label and the context that makes the choice obvious ("Feed mill - 4,200 bu free - 8 mi"); no destination key, booking id or lot id is ever typed.

## Screens and panels

- **Destination board:** one row per buyer with name, commodity accepted, a free/total capacity bar in bu with text, distance, estimated net, and a status chip (Open / Nearly full / Full / Closed today). The feed mill row is pinned and labelled.
- **Truck card:** driver, load in bu, status (Idle / Queued / Weighing / Unloading), position in queue and ETA.
- **Booking card:** receiver, date, load, status (Reserved / Delivered / Expired), and a cancel action.
- **Ticket:** buyer, commodity, bushels, moisture, gross, freight, drying or handling, net; a "posted to cash" badge.
- **Empty state:** "No truck available. Hire a logistics driver or wait for the current haul."

## Feedback and consequences

- **Before booking:** free capacity, distance and net estimate for each receiver; a full receiver is disabled with "Full today - 0 bu free".
- **If the first choice fills:** "The feed mill is full. Riverbottom elevator has room and is 12 mi further; net is $X lower." -> one-click reroute.
- **After delivery:** the ticket lands in the inbox, cash posts once, and the destination's capacity bar drops.
- **Warnings:** truck already assigned, booking expired, receiver closed, load exceeds remaining capacity.
- **In-dialog receipt:** after sending, the dialog keeps a receipt - truck, receiver, bushels, freight, gross and net - with "Post another load" and "Done", instead of closing into a toast.
- **Deal visible before commitment:** the booking step shows free capacity before and after, the freight estimate, the net estimate (labelled estimate) and the one consequence that matters - which receiver loses the slot - before the player confirms.

## Progression and unlocks

- Introduced at the first harvest that needs hauling.
- Tutorial chain: open the board -> book the feed mill -> deliver -> read a ticket.
- Later: a second truck, multiple buyers, spot versus booked deliveries, and price comparison across elevators.

## Failure and recovery

- "The feed mill has no room for this load." -> the board highlights two alternatives with room.
- "This booking already delivered." -> "View ticket".
- "The truck is already assigned to another booking." -> "View the active booking".
- "The booking expired and the capacity was released; nothing was charged." -> "Book again".
- A failed delivery keeps the load on the truck and charges nothing; the truck card says what to do next.

## Workers and automation

- Hauling is a work order: a logistics driver and truck are bound, and the crew panel shows the assignment.
- The dispatcher automation can rank and pre-book, but the player approves the route unless they explicitly hand it over.
- AI mode: the cockpit shows every destination the model considered and why it picked one.

## Accessibility and comfort

- Capacity bars always carry a bu number and text status.
- The board is a keyboard-navigable table with a caption.
- Truck status changes are announced politely, not as focus-stealing alerts.
- Distances and money use tabular figures with units.
- Reduced motion stops the truck progress animation.
- Keyboard path: Tab reaches the destination table, arrow keys move between rows, Enter books the focused receiver, and Escape closes the booking sheet with focus returned to the row that opened it.
- At 360 px the board becomes one stacked card per receiver (name, free/total bar, distance, net) with no horizontal overflow, and Book/Send targets stay at least 44 px.

## Player mental model and learnability

- **Prerequisites:** the student knows grain is harvested into a lot and moved by truck, and that a buyer pays for a load.
- **Likely misconception:** any truck can go anywhere. The destination board shows each buyer's free capacity in bu and a Full chip, so a student sees a receiver can say no.
- **First success:** book the pinned feed mill for one truck, send it, and read the ticket with gross, freight and net.
- **Teaching order:** the waiting truck, the destination board, ranking, booking, delivery, the ticket, then rerouting.
- **Safe practice:** a cancelled booking releases capacity with no charge, and a failed delivery keeps the load on the truck.

## Usability risks

- **Booking a receiver that fills before the truck arrives** - prevention: the booking reserves against that receiver and the status chip updates live; recovery: the reroute card names an alternative with its extra distance and net difference.
- **Double-reserving capacity with a stale booking** - prevention: expired bookings show Expired and release their slot; recovery: "Book again" starts from current free capacity.
- **Reading the estimate as the ticket** - prevention: the board's net is marked estimate and the ticket is visually separate; recovery: the ticket explains each deduction line.
- **Sending a truck that is already assigned** - prevention: the truck card shows its active booking; recovery: the error links to that booking.
- **A disabled Book button with no visible reason** - prevention: a receiver that cannot be booked keeps its row and states why on its face ("Closed today" or "0 bu free - reroute"), and the default selection skips it; recovery: the row offers the reroute action.
- **A missing capacity read as zero** - prevention: if a buyer's capacity has not been published yet, the row says "capacity not published" rather than showing 0 bu free; recovery: a refresh action re-reads the board.
- **A booking sheet that traps the player** - prevention: Escape closes it with a discard guard when a date is chosen, and focus returns to the originating row; recovery: the draft is kept on the booking card.

## Emotional experience and pacing

- **Before:** the small pressure of grain ready and a truck idle.
- **During:** focus on the board - who has room, who is close, who pays best.
- **After:** the calm of a clean route and a printed ticket.
- **Peak and ending:** the reroute that saves the load when the feed mill fills is the peak; the settlement ticket is the ending.

## Juice and feedback moments

- **Destination ranked** (level 1): the chosen row lifts with its reason line ("closest with room"); reduced motion: the reason appears as text; sound: none.
- **Truck departs** (level 2): the truck tile travels the lane and the status moves Idle to En Route; reduced motion: status text change with a static route line; sound: engine hum, opt-in.
- **Ticket posted** (level 2): the net amount counts up once and the capacity bar drops; reduced motion: final figures with a highlight; sound: none.
- **Receiver full** (level 1): the row reads "Full today - 0 bu free" with a reroute button, not an error tone; reduced motion: same; sound: none.

## Open questions

- Does ranking by net revenue hide the value of a closer but cheaper receiver, and should the player be able to re-rank by distance?
- How many alternative buyers are needed before the reroute card feels like a choice rather than a consolation?
- Is the pinned feed mill row helpful for a first load and clutter by the fifth?

## Acceptance criteria

- [ ] A student can route a truck to a receiver with room without reading JSON or a tool name.
- [ ] Each buyer's free capacity is visible and matches what the delivery enforces.
- [ ] A full receiver is skipped or rerouted, never silently rejected.
- [ ] A stale booking cannot reserve the same capacity twice.
- [ ] The settlement ticket is readable and appears in the inbox and ledger.
- [ ] Freight and proceeds post once and NAV counts the lot once.
- [ ] No raw destination key, booking id or lot id appears on the board, the booking sheet or the ticket; ids live only in a disclosure.
- [ ] Every load field is bounded by free capacity, unit-labelled in bu and defaulted to the truck's load.
- [ ] The booking sheet shows free capacity before and after, the freight and the net estimate (labelled) before the player commits.
- [ ] Sending a truck ends in an in-dialog receipt with gross, freight and net and a "Post another load" action.

## Core dependencies (out of scope)

- Exact receiving bands per buyer, competitor occupancy and the ranking formula are engine/catalog truth.
- Freight rates, drying charges and settlement math are server-side.
- The canonical destination key that stops bookings splitting across aliases is engine plumbing; the UI only needs one honest row per real receiver.
