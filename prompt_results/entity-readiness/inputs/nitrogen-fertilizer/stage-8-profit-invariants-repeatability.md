# Stage 8: Profit, invariants and repeatability

Entity `fertilizer-n`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | Purchase posts prepaid/cash once ([[../../../src/farmbench/engine/input-market.ts]]:920-932); delivery moves prepaid→inventory (input-market.ts:1076-1092); application posts fertilizer/inventory ([[../../../src/farmbench/engine/crop-operations.ts]]:546-565). | source-verified |
| No double count | Application consumes the delivered lot's value, so cost is not posted twice. | source-verified |
| Invariants | `assertStateInvariants` runs each tick ([[../../../src/farmbench/engine/state/invariants.ts]]:3); nutrient mass balance is asserted on every soil flux ([[../../../src/farmbench/engine/soil.ts]]:652). | source-verified |
| NAV | `NavBreakdown` includes `inventory`, `obligations`, `termLoanDebt`, `debt` ([[../../../src/farmbench/engine/scoring.ts]]:70-116). | source-verified |
| Survival across tick | Soil and inventory live in `FarmState`; the agronomy pass re-reads them next tick ([[../../../src/farmbench/engine/agronomy.ts]]:1375). | source-verified |
| Second season | Records are keyed to `yearIndex`; split-N counts only the current crop year ([[../../../src/farmbench/tools/registry-work-orders.ts]]:485-497). | source-verified |
| Economic reconciliation | No committed calibration ties N cost to a realized yield gain; uptake/sufficiency are labelled provisional ([[../../../lat.md/nutrient-herd-detail.md]]:19). | source-verified (absence) |

## Source-derived arithmetic

- Cost of the corn reference rate: 148 lb/ac × 55 ¢/lb ≈ **8,140 ¢/ac** before market/standing multipliers (fertilizer.json:9; nutrient-herd-detail.md:27).
- Harvest removal at 200 bu/ac = 180 lb N/ac (nutrient-demand.ts:296-302), above the reference rate, so soil N and mineralization are material to the balance.
- This proves the magnitudes are non-trivial; it does **not** prove a positive return, because the yield response curve is provisional and seed-dependent.

## Stage verdict

**Partial.** Technical durability and accounting are supported; **economic viability is not evidenced** (finding N-9). A fixed-seed 365-day run was not executed, so terminal-state reachability is not claimed.
