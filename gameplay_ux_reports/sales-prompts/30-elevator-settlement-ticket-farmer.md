# Elevator settlement ticket - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Booking, hauling and settlement are real tools and the engine already publishes elevator slots, queue, handling and lot quality, but there is no Elevator card, inspection panel or settlement ticket screen.

## What the prompt asks for

- An Elevator card with open slots, queue, today's posted bids and a `settle due tickets` badge.
- A Haul and settle flow with lot quality visible before booking.
- An inspection panel: each defect with a gauge, the grade it implies and the discount it triggers.
- A settlement ticket: header with date, buyer, truck and lot; line items for gross, each defect dockage, grade discount, moisture shrink, handling and net; a large total.
- A bin-mixing warning before combining lots of different quality, with the grade consequence.
- A receipt showing the posted amount and whether it went to cash or a receivable.
- Drying or cleaning offered with cost and expected improvement before the player chooses.
- An expandable dockage explanation (`2% moisture over standard x 1.2% shrink x 500 bu = X bu`).
- A rejected load that stays with the player, with the reason and a next step.
- A ticket-total mismatch state with the two numbers side by side and `Request review`.
- Journal/inbox results linked to the ticket and receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Elevator card with slots, queue, bids, settle badge | no | no | no | `sales.elevator` (`slots`, `capacityUnits`, `bookedUnits`, `queueDays`, `handlingCentsPerBu`, `freightCentsPerKm`, `enablingTool`) exists in `src/farmbench/engine/observe.ts` but is unrendered |
| Lot quality before booking | partial | partial | no | Holdings shows product, quantity and value (`holdings-card.tsx`); quality lives in `saleableLots` (`moisturePct`, `testWeightLbPerBu`, `mycotoxinRiskIndex`, `dockagePct`) and is not shown |
| Inspection panel with gauges | no | no | no | `quote_elevator_inspection` is a specialist tool; result text only |
| Settlement ticket with line items | no | partial | no | `settle_elevator` is a generic form; the inbox text blob is the only output (`InboxEntryView.text`) |
| Bin-mixing warning | no | no | no | `binMixingDockagePct` exists on lots; no warning before a haul |
| Posted-to cash or receivable | partial | partial | no | Cash badge updates in the header (`PlayScreen.tsx`); no receipt line saying where it posted |
| Drying/cleaning offer with cost | no | partial | no | Dryer/cleaning tools exist but are separate forms; no integrated offer |
| Rejected load with next step | partial | partial | no | Error toast/inbox text; lot stays in Holdings |
| Ticket mismatch review | no | no | no | No ticket reconciliation view |

## Gaps

- No Elevator card or ticket component exists in `src/_astro/src`; `action-catalog.ts` has no elevator, haul or settle verbs.
- `TurnContext` does not project `sales.elevator`, `saleableLots` quality or delivery bookings; only the raw observation carries them.
- `PreviewResults` cannot render a ticket waterfall, a bin-mixing warning or a posted-to line.
- There is no bin-mixing warning even though the engine computes the dockage on the lot.
- Settlement results are prose, so the total cannot be reconciled against the posted cash.

## Proposed UX

- **Elevator card** (Guided Farm, Market group): open slots today (`1,800 of 5,000 bu`), queue (`~40 min`), posted bid per crop, and a `Settle due tickets (2)` badge.
- **Haul planner dialog**: lot picker with a quality summary (`Moisture 16.8%, TW 56, dockage 1.2%`), destination ranked by net, delivery day, truck. Before confirm: `Estimated ticket $5,880-$6,020`, a bin-mixing warning if the load combines grades (`Mixing A and C prices the whole load at C - split instead?`), and `Dry first: $180, +2 bu saved`.
- **Settlement ticket panel**: header (day, buyer, truck, lot), line items (`Gross 500 bu x $5.40`, `Moisture shrink -12 bu`, `Grade 2 discount -$0.08/bu`, `Handling -$0.02/bu`, `Net $2,946.00`), a large total, and a `Show the math` expander per line.
- **Posted-to line**: `Posted to cash` or `Posted to receivable, due day 160`, linked to the ledger entry.
- **Mismatch state**: `Ticket total $2,946.00` vs `Posted $2,901.00`, with `Request review` and both numbers side by side.
- **Rejected load card**: reason, lot retained and `Re-dry` / `Haul elsewhere`.
- **Primary flow**: Elevator -> Book -> Haul -> Ticket -> read lines -> Settle -> receipt.

## Data and server needs

- Add an `elevator` projection to `TurnContext`: slots (day, capacity, booked, available), queue days, operating hours, handling/freight, posted bids, due tickets and `enablingTool`.
- Project lot quality from `sales.saleableLots` (`grade`, `moisturePct`, `testWeightLbPerBu`, `dockagePct`, `mycotoxinRiskIndex`, `binMixingDockagePct`, `wetHoldingHours`, `phiViolated`) into the haul planner.
- Return a structured ticket from `settle_elevator` and `haul_load` into `InboxEntryView.details` (gross, each dockage line, shrink, handling, net, postedTo, postedCents, ticketId, lotId).
- Expose the delivery booking (day, destination, bushels, status) so the checklist can reflect Booked/Hauled/Settled.
- Redaction: keep grading tables and dockage formulas hidden; show applied values and the explanatory math.

## Accessibility

- The ticket is a semantic table with a text summary (`You delivered 500 bu, lost 12 bu to moisture, grade 2 discount 8 cents/bu, net ...`).
- Grades use text labels; dockage shows both percentage and bushels.
- Numbers align in tabular columns.
- Keyboard path: Elevator -> Book -> Haul -> Ticket -> Settle.
- Reduced motion disables the scale-house animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Lot quality is visible before a haul is booked.
- [ ] Every ticket line item is labelled and the lines sum to the total.
- [ ] The ticket total equals the amount posted to cash or receivables.
- [ ] Bin-mixing is warned about before the load is combined, with the grade consequence.
- [ ] Drying or cleaning offers a cost and expected improvement before the player chooses.
- [ ] A rejected load stays with the player, with the reason and a next step.

## Core dependencies (out of scope)

- Grading standards, dockage tables, moisture shrink, drying physics and handling fees are engine and catalog calibration.
- Elevator capacity and queue behavior belong to the logistics system.
- The exact numeric bases are engine truth; the UI's job is to display and reconcile them.
