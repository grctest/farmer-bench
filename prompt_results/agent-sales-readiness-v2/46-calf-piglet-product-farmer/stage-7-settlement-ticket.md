# Stage 7 - Settlement ticket

Question: trace cash or receivable posting and any buyer-standing effect for each species.

## What works

- Ledger posting in `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1499-1530`):
  - `cash` is debited when no processor pickup is scheduled; `receivables` is debited when `schedulePickup`/`channel: processor` creates a pickup item.
  - `inventory` is credited by the removed lot book value.
  - The margin is booked to `livestock_sales` (credit when revenue > book value, debit otherwise), and `livestockSaleBookValueEntries(livestockBookValueCents)` reconciles any live herd book value removed at sale.
- Buyer standing: `recordSaleReputation({...}, 'processor', revenueCents)` updates the processor reputation from the settled sale (`registry-livestock-sales.ts:1534`; `src/farmbench/engine/reputation.ts#recordSaleReputation`).
- The data payload reports `quantitySold`, `priceCentsPerUnit`, `revenueCents`, `bookValueCents` and, for weaned lots, `weanedHeadPremiumCents` plus the herd NAV (`registry-livestock-sales.ts:1548-1580`).
- Pickup scheduling is validated (`pickupDay` must be today or later, 553-566) and creates a `scheduled` processor pickup (`processorPickupFromSale`, 1450-1470).

## What is broken or missing

- No settlement defect found for either species: beef-calf and piglet share the same posting path and differ only in catalog price and species mapping.
- The receivable leg is only reached with `schedulePickup: true` or `channel: processor`; a plain spot sale pays cash. That is intended, but it means "receivable vs cash" is a caller choice, not a species property - worth documenting for agents.

## Fix

No code fix. Documentation: state in the sale tool description that processor pickup defers cash into `receivables` until the pickup settles.
