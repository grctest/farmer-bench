# Stage 8: Profit, invariants and repeatability

Entity `fertilizer-n`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | Purchase posts prepaid/cash once (`src/farmbench/engine/input-market.ts:920-932`); delivery moves prepaid→inventory (`:1076-1092`); application posts fertilizer/inventory at the consumed book value (`src/farmbench/engine/crop-operations.ts:598-617`). | source-verified |
| No double count | The application consumes the delivered lot's value, so the same cents are not expensed twice; a partial lot keeps its remaining book value (`src/farmbench/engine/crop-operations.ts:824-848`). | source-verified |
| Invariants | `assertStateInvariants` runs each tick (`src/farmbench/engine/state/invariants.ts`); nutrient mass balance is asserted on every soil flux (`src/farmbench/engine/soil.ts:652`); open fertilizer orders may not reserve more than available inventory (`src/farmbench/engine/state/invariants.ts:940-967`). | source-verified |
| NAV | `NavBreakdown` carries `inventory`, `prepaidExpenses`, `obligations`, `debt` and `total` (`src/farmbench/engine/scoring.ts:69-116`). | source-verified |
| Survives the tick | Soil, inventory and work orders live in `FarmState`; agronomy re-reads them each tick (`src/farmbench/engine/agronomy.ts:1404-1414`). | source-verified |
| Second season | Split-N counts only completed applications in the current crop year (`src/farmbench/tools/registry-work-orders.ts:492-504`); application records carry `appliedYearIndex`/`appliedDay` (`src/farmbench/engine/crop-operations.ts:793-794`). | source-verified |
| Economic reconciliation | No committed calibration ties N cost to a realised yield gain; uptake/sufficiency and the MRTN band are labelled provisional (`src/farmbench/engine/crop-nutrients.ts:158-188`). | source-verified (absence) |

## Source-derived arithmetic

- Cost of the corn reference rate: 148 lb/ac × 55 ¢/lb ≈ **8,140 ¢/ac** before standing/market multipliers (`src/farmbench/catalog/data/products/fertilizer.json:9`).
- Harvest removal at 200 bu/ac = 180 lb N/ac (`src/farmbench/engine/nutrient-demand.ts:296-302`), above the reference rate, so soil N and mineralization are material to the balance.
- The N burn trigger needs soil N > 1.4× crop demand (`src/farmbench/engine/spatial-nutrients-spray-health.ts:77`); with corn demand ≈ 258 kg N/ha at 200 bu/ac, the 250 lb/ac cap (≈ 280 kg/ha) is near but not far beyond that trigger.
- This bounds magnitudes; it does **not** prove a positive return, because the yield response curve is provisional and seed-dependent.

## Trace

- Public tools: `order_input`, `fertilise_field`, `get_nav_breakdown`.
- Handler/settlement: `placeInputOrder`, `deliverDueInputOrders`, `applyFertilizerWorkOrder`.
- Scheduler/Night: work-order completion through `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1703-1705`); Night finance composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- Persisted state/invariants: ledger, inventory, soil, work orders.
- Observation/NAV: `computeNav`/`scoreFarmRun` (`src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`).

## Findings

- **N-8 (Medium):** economics not evidenced. The mechanism is provisional and no committed fixed-seed N-response reconciliation exists (see verification.md).

## Stage verdict

**Partial.** Technical durability and accounting are supported; **economic viability is not evidenced**. No fixed-seed 365-day run was executed, so terminal-state reachability and the second-season replay are reasoned from source, not probed.
