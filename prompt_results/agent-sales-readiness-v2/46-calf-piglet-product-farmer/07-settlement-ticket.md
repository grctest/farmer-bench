# Stage 7 — Settlement ticket

Question: trace cash or receivable posting and any buyer-standing effect for each species.

## What works

- **source-verified** With `schedulePickup`, revenue posts to `receivables` and a processor pickup item is scheduled; otherwise it posts to `cash` (`registry-livestock-sales.ts:1415-1485`).
- **source-verified** Inventory book value is credited and the gain/loss to `livestock_sales` is booked, plus herd book-value entries when head is removed (`:1470-1520`).
- **source-verified** `recordSaleReputation(..., 'processor', revenueCents)` updates processor standing for every product (`:1520-1540`).
- **source-verified** The result reports product, quantity, unit, price, revenue, book value, residue test/lineage, certification premium, and ignored args (`:1540-1620`).
- **source-verified** A pickup receivable is settled by the shared processing settlement (`lat.md/finance.md:89`; `market-system.ts#settleProcessingItems`).

## What is broken

- **source-verified** Cash is posted immediately even when the goods come from a scheduled pickup? No: with a pickup the revenue goes to receivables and cash is not refreshed; without one it posts cash. The split is correct, but the agent must opt into `schedulePickup` to get the deferred form.
- **source-verified** There is no per-species price band; pork and beef-calf share the generic grade path.

No standing or posting defect found.
