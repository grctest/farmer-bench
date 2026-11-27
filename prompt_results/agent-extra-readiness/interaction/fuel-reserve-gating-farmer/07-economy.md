# Stage 7 — Economy

Persona step: decide whether careful bulk buying and reserve management lower real cost and change throughput.

## Source-verified

- `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`: 1000 L → 5%, 500 L → 2%, no stacking; `DIESEL_PRICE_CENTS_PER_L = 120`, `FUEL_DELIVERY_FEE_CENTS_PER_L = 15`; `fuelDeliveryCostCents(litres, price)` = `litres * (price + 15) - round(gross * discount)`.
- `refuel` yard path uses that helper for the shortfall and posts `prepaid_expenses`/`cash` (stage 2), so bulk buying really does reduce cash outlay at delivery.
- `postWorkOrderCosts` regime branch prices burn at base 120¢/L regardless of what was paid (stage 6), so the *operating* cost line does not reflect the discount.
- Reserve management changes throughput: `machineCapabilityVerdict` refuses work at ≤5 L and `machinery-system.ts:466-477` pauses dry orders, so a farm that fails to refuel loses field hours. This part is live.

## Runtime probe (seed 1)

Pump refuel of 60 L charged 140¢/L and posted `fuel_expense 8400/cash 8400`; a 1000 L delivery would instead use `fuelDeliveryCostCents` (5% tier). No bulk-delivery or full burn-cost reconciliation probe was run, so the saving is **source-verified** at the quote helper and pump probe, not end-to-end probe-observed.

## What works / what is broken

- **Works**: bulk discount is real at the delivery quote; reserve gating really changes schedulable throughput.
- **Broken**: the discount does not flow into the scheduler's regime burn posting, so NAV/cost reports understate or misattribute the benefit depending on the path.
- **Fix**: implement the stored-price fix from stage 6; add a short probe comparing `refuel` delivery cash with the subsequent `postWorkOrderCosts` fuel debit for the same litres.
