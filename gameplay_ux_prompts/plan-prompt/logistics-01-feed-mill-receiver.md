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

## Acceptance criteria

- [ ] A student can route a truck to a receiver with room without reading JSON or a tool name.
- [ ] Each buyer's free capacity is visible and matches what the delivery enforces.
- [ ] A full receiver is skipped or rerouted, never silently rejected.
- [ ] A stale booking cannot reserve the same capacity twice.
- [ ] The settlement ticket is readable and appears in the inbox and ledger.
- [ ] Freight and proceeds post once and NAV counts the lot once.

## Core dependencies (out of scope)

- Exact receiving bands per buyer, competitor occupancy and the ranking formula are engine/catalog truth.
- Freight rates, drying charges and settlement math are server-side.
- The canonical destination key that stops bookings splitting across aliases is engine plumbing; the UI only needs one honest row per real receiver.
