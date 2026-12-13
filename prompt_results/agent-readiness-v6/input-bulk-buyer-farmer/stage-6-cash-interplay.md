# Stage 6 - Cash interplay

Trace prepaid inputs, payable-wall visibility, operating-line interest, and any actual inventory carrying cost; distinguish modeled credit cost from narrative.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Prepaid inputs | Order time debits `prepaid_expenses`, credits cash; delivery reverses into `inventory` (`src/farmbench/engine/input-market.ts:900-930`, `:1080-1100`). |
| In-transit visibility | `inputOrdersInTransitCents` sums scheduled input-delivery amounts into observation (`input-market.ts:1140-1144`, `:1550-1570`). |
| Payable wall | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` lists loans, obligations and scheduled payables within 30 days (`obligations-night.ts:57-126`, `:127-140`). `input_delivery` is not in `PAYABLE_SCHEDULED_KINDS` (`:57-62`) - it is prepaid, so it is not a payable, but it is also absent from this one-read wall (F-07, Low; visible instead via `inTransit`). |
| Operating-line interest | `src/farmbench/engine/finance.ts#accrueInterest` posts real interest on drawn balances; `src/farmbench/engine/credit.ts#creditDecision`/`#creditRatePct` price new credit from state (`credit.ts`). |
| Inventory carrying cost | Real and bounded: under an active supply shock, `src/farmbench/engine/finance-system.ts#inventoryCarryChargeNight` debits `storage` and credits cash for `min(100_000, sum(max(1, round(value x 0.0001))))` per night (`finance-system.ts:64-113`), called from `createFinanceSystem` (`:200`). Outside shocks it is zero. |
| Distinguish modeled from narrative | The carry charge is a ledger posting (modeled); "storage spoilage" narrative is separate. Interest is modeled; "opportunity cost of cash" is not. |

## Trace

- Bulk buy -> prepaid asset -> inventory -> nightly carry (only while shocked) -> cash.
- Cash shortfall -> operating line -> interest accrues nightly -> repayment obligation appears in the payable wall.
- A just-in-time buyer avoids carry but risks stock-out; an overbought buyer pays 0.01%/night of inventory value while a shock is active (max 1,000 c/night).
