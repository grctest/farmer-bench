# Elevator buyer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-14-elevator-buyer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - grain can be sold and elevator slots and settlements are Manual tools, but there is no Elevator screen, slot calendar, queue board, itemized sale preview or settlement ticket.

## What the prompt asks for

- Make a grain sale a transparent ticket: gross, shrink, dockage, grade, handling, freight and net.
- Teach quality: wet grain is rejected or docked, and drying before the sale can pay.
- Make the elevator a real place: operating hours, finite slots, a queue shared with NPC farms.
- Make standing matter for price and terms, and make it earnable.
- Keep the buyer as a counterparty with no invented person or home life.
- Provide the Elevator screen, Sell grain flow, Slot calendar, Queue board and Settlement ticket.
- Support booking a slot, selling, drying a lot, negotiating, reading the ticket, checking standing and rebooking a lost slot.
- Preview every deduction as a line with its reason, plus "if you dry first, you'd gain about $X".
- Warn about high moisture rejection, closing hours and contested slots.
- Track the queue and post the ticket after commitment; the journal records net and standing change.
- A replayed ticket is impossible: the receipt says paid once and stays paid.
- Recover from wet lots, out-of-hours, lost slots, excessive dock, replayed tickets and low standing.
- In AI mode, show the sale decision, negotiation and final net.
- Ticket as a real table, moisture and grade as numbers plus words, queue position as text plus ETA range, keyboard slot calendar with list view, consistent money columns and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Elevator screen with standing and hours | no | no | no | Standing lives in the observation; `get_reputation` is a Manual tool |
| Book a slot | no | partial | no | `get_elevator_slots` is a Manual tool; no calendar or booking UI |
| Sell grain with a ticket preview | partial | partial | no | `action-catalog.ts` `sell` (`sell_product`); `PreviewResults` shows code/sections/primitive details |
| Dry a lot | no | partial | no | Drying tools exist in the registry and appear in `PlayScreen`'s tool browser |
| Negotiate | no | partial | no | Negotiation tool is Manual-only; no rounds panel |
| Queue board with position and ETA | no | no | no | No queue component; slot data is a raw tool result |
| Settlement ticket in records | no | partial | no | Records list ids; the ticket is not rendered as a receipt |
| Buyer standing and its price effect | no | no | no | `elevatorMultiplier` is computed server-side in `observe-views.ts` but not projected to the UI |
| Wet-lot / out-of-hours / contested warnings | no | no | no | Nothing surfaces these before commitment |
| AI sale view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/game/action-catalog.ts` `sell` has no lot quality context and no elevator-specific flow; slots and settlement are uncatalogued specialist tools.
- `src/_astro/src/components/game/records-dialog.tsx` lists ticket ids with a short detail; there is no receipt table or paid stamp.
- `src/_elysia/app/src/sessions/observation.ts` keeps elevator standing, slots and settlement in the untyped `observation`; `protocol.ts` has no elevator view.
- `src/_astro/src/components/play/preview-results.tsx` renders a flat key/value grid; it cannot group gross, shrink, dockage, grade, handling, freight and net.
- `src/_astro/src/components/game/journal-panel.tsx` shows deadlines as text; elevator closing times are not surfaced as urgency.
- `src/_astro/src/game/view-model.ts` has no lot-quality or buyer model.

## Proposed UX

- **Elevator screen (Guided, from Sell or the Neighbours/Market area):** buyer name, standing band with "Friendly: 3% better price", operating hours, today's capacity, and quick links Sell, Slots, Queue.
- **Slot calendar:** a week view of finite slots with availability, your bookings and NPC contention. A list view toggles for keyboard users.
- **Queue board:** your position, estimated wait as a range, and the unload window. A "leave now / wait" recommendation.
- **Sale preview:** a ticket-shaped panel with rows Gross, Moisture shrink, Dockage, Grade discount, Handling, Freight, Net. Each row has a "why" tooltip. A hint line: "If you dry first, you'd gain about $X".
- **Moisture disposition:** "18%, too wet - the elevator will reject this lot" with Dry and See other buyers.
- **Settlement ticket:** final receipt with a Paid stamp, ticket number, date and net, reachable from Records.
- **Negotiation panel:** rounds left, buyer's move, relationship bar, expiry.
- **Low standing:** "Terms are worse at this standing" and what would improve it.
- **Replayed ticket:** blocked with "This ticket is already paid" and the receipt shown.
- **Primary flow:** lot says Ready to sell -> Sell -> pick lot and slot -> preview ticket -> adjust (dry, change buyer) or Confirm -> queue board tracks position -> ticket posts and the journal records net.

## Data and server needs

- Add an `elevator` projection to `TurnContext`: standing, band, priceMultiplier, hours, capacityUnits, bookedUnits, your slot, queue position, ETA, and open tickets.
- Extend inventory lots with moisture, grade, test weight and sellability so the UI can explain disposition.
- Add `settlementTickets` (ticketId, day, grossCents, shrinkCents, dockageCents, gradeCents, handlingCents, freightCents, netCents, paid) to `SessionDetail` records.
- Extend `PreviewResult` with the itemized ticket lines and "dry first" comparison.
- Surface contested slots, closing times and moisture rejection as warnings before Confirm.
- Add `GET /api/sessions/:sessionId/elevator` and `GET /api/sessions/:sessionId/settlements/:ticketId`; reuse `/preview`.

## Accessibility

- The ticket is a real table with labelled rows and a total, readable by screen readers.
- Moisture and grade are numbers plus words ("18%, too wet").
- Queue position is text plus an ETA range.
- The slot calendar is keyboard-navigable and has a list view.
- Money columns align and use one currency format.
- Reduced motion removes the truck animation; the queue list remains.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can sell a lot and explain the net from the ticket without reading JSON.
- [ ] Moisture, grade, dockage and handling are visible before the player commits.
- [ ] Operating hours and slot contention are visible, and a slot cannot be double-booked.
- [ ] Standing affects terms and the effect is stated.
- [ ] A ticket cannot be replayed for a second payment.
- [ ] A rejected or docked lot shows a specific reason and a next action.

## Core dependencies (out of scope)

- Handling fees, moisture shrink, grade discounts, dockage, hours, queue draws, slot allocation and negotiation profile math are engine rules. The UX presents them.
- The buyer counterparty is a reputation key with no named person in the catalog; a buyer staff identity would require catalog work.
- No home-life dimension exists for the buyer.
