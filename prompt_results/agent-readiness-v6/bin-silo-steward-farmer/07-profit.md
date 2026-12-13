# Stage 7 - Profit

**Verdict: Settlement mechanics are source-supported; persona economics are not verifiable without an authorized run.**

Storage costs (prep, bait, fan power, repairs, capital) post to the ledger, and the returns come from preserved quantity and grade at sale: shrink and dockage are removed before the settled price, drying credit is settled at the elevator, and inventory/cash/NAV move once per sale.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `sell_spot` | `markets-tool-sell-spot.ts` | source-verified |
| Exposed | `schedule_delivery` / `haul_load` / `settle_elevator` | `logistics.ts` | source-verified |
| Effective | settled lot price reads persisted grade/value | `settledLotPriceCents` (`market-sale-paths.ts`) | source-verified |
| Effective | moisture disposition and drying credit | `elevatorMoistureDisposition` (`elevator.ts`) | source-verified |
| Effective | inspection dockage can only downgrade | `inspectionDefectReveal` (`elevator.ts:779-830`) | source-verified |
| Effective | queue cost | `elevatorQueueCost` (`market-sale-paths.ts` / elevator) | source-verified |
| Settled | inventory removal and cash | `sellSpotLot` (`markets.ts`) | source-verified |
| Settled | NAV | `scoreFarmRun` (`scoring.ts`) | source-verified |
| Reconcile | repeated storage cycles | structural, not measured | not re-probed |
| Runtime | seed-42 P&L | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Sale price comes from state, not caller | `settledLotPriceCents` refuses caller marks (`market-sale-paths.ts`) | source-verified |
| Drying credit is settled at intake | `elevatorMoistureDisposition` (`elevator.ts`) | source-verified |
| Dockage is seeded but bounded to a downgrade | `inspectionDefectReveal` (`:779-830`) | source-verified |
| Storage loss reaches the sale grade | `grainGradeAfterAging` → `settlementGradeAfterStorage` (`market-system.ts:714-727`) | source-verified |
| Profit for this persona is unestablished | no run | not re-probed |

## Gaps

- Economic result: **not verifiable**. No repeated storage cycles were run; prep/bait/aeration spend versus avoided shrink and grade retention is unmeasured.
- Neither seed 1 profitability nor generic reference profitability would establish this persona's viability.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
