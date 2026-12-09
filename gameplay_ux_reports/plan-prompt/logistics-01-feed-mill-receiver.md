# Feed-mill receiving destination - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/logistics-01-feed-mill-receiver.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `get_elevator_matrix`, `haul_load`, `schedule_delivery` and `settle_elevator` are available tools and settlement text reaches the inbox, but there is no destination board, capacity bar, truck card, booking card or reroute flow.

## What the prompt asks for

- Each buyer as its own destination with a receiving band and free capacity.
- Destinations ranked by distance and net revenue; a full receiver skipped, not a stranded truck.
- A stale booking cannot reserve the same capacity twice.
- A settlement ticket that is understandable: gross, freight, deductions, net.
- The queue visible: which truck, where, how long, waiting for what.
- A full receiver becomes a clear, non-destructive reroute.
- Guided Farm haul card, destination summary and settlement inbox card.
- Manual Logistics tools, haul board with buyer picker and Sales > Tickets records.
- AI routing decision - ranked destinations, chosen one, reason - and the ticket.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Destination board with capacity | no | partial | no | `get_elevator_matrix` is a generic tool entry (`PlayScreen.tsx:667-792`); result is text/JSON, not a board |
| Rank destinations by distance/net | no | no | no | No ranking surface; tool returns matrix data only |
| Book a slot | partial | partial | no | `schedule_delivery` via schema form (`schema-form.tsx`); no booking card |
| Send truck and track status | partial | partial | no | `haul_load` is a specialist tool (`action-catalog.ts:624-640`); no truck card or queue |
| Cancel a booking | partial | partial | no | Tool action only; no booking list |
| Read the settlement ticket | partial | partial | no | Inbox entry text (`journal-panel.tsx:198-241`); no ticket card or ledger split |
| Full receiver -> reroute | no | no | no | A refusal arrives as a code/message (`language.ts:32-38`) |

## Gaps

- No destination board, no free/total capacity bar, no status chips (Open / Nearly full / Full / Closed today).
- The feed mill is not pinned or labelled anywhere; all buyers are indistinguishable tool arguments.
- No truck card (driver, load, status, queue position, ETA) and no booking card (receiver, date, load, status, cancel).
- No ranking logic or reason display, so students cannot see *why* one destination is better.
- Settlement arrives as prose in the inbox; gross/freight/deductions/net are not separated visually.
- A full receiver produces a rejection, not a one-click reroute with the net difference.

## Proposed UX

- **Haul board** in the Guided Farm (and a Logistics section in Manual) as a table: buyer, commodity accepted, capacity bar with "12,000 / 20,000 bu free", distance, estimated net and status chip. The feed mill row is pinned at the top and labelled.
- **Ranking toggle**: "Best net" / "Closest", with the reason on each row ("$X more net, 12 mi further").
- **Booking flow**: choose receiver -> pick date and load -> booking card appears with Reserved status and a Cancel action.
- **Truck card**: driver, load in bu, status (Idle / Queued / Weighing / Unloading), queue position and ETA.
- **Ticket card** in the inbox: buyer, commodity, bushels, moisture, gross, freight, drying/handling, net, and a "posted to cash" badge linking to the ledger.
- **Reroute dialog** when a receiver is full: "The feed mill is full. Riverbottom has room, 12 mi further, net $X lower" with Reroute / Keep waiting.
- Primary flow: grain ready + truck idle -> haul card -> destination board -> book -> send -> queue -> ticket -> next truck or reroute.

## Data and server needs

- `TurnContext` needs `DestinationView` (buyer id/name, commodity, capacity, free, distance, net estimate, status), `BookingView` (receiver, date, load, status), `TruckView` (driver, load, status, queue, ETA) and `TicketView` (gross, freight, deductions, net, posted).
- Protocol: those views in `protocol.ts`; routes `GET /api/sessions/:id/logistics/destinations`, `GET /api/sessions/:id/logistics/bookings`; bookings and reroutes through `POST /api/sessions/:id/preview` first.
- `records.ts` skips `market` (`records.ts:15-29`), so buyer capacity and prices cannot come from Records; they need explicit projections.
- `redactSeeds` (`observation.ts:22-36`) is not relevant here, but `TurnResultView` needs per-call details so a ticket can show its settlement lines (`protocol.ts:681-688`).

## Accessibility

- Capacity bars always carry a bu number and a text status.
- The board is a keyboard-navigable table with a caption.
- Truck status changes are announced politely, not as focus-stealing alerts.
- Distances and money use tabular figures with units.
- Reduced motion stops the truck progress animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each buyer's free capacity is visible and matches what delivery enforces.
- [ ] A full receiver is skipped or rerouted, never silently rejected.
- [ ] A stale booking cannot reserve the same capacity twice.
- [ ] The settlement ticket is readable and appears in the inbox and ledger.

## Core dependencies (out of scope)

- Exact receiving bands per buyer, competitor occupancy and the ranking formula are engine/catalog truth.
- Freight rates, drying charges and settlement math are server-side.
- The canonical destination key that stops bookings splitting across aliases is engine plumbing; the UI needs one honest row per real receiver.
