# Stage 8: Profit, invariants and repeatability

Entity `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | Purchase prepaid/cash ([[../../../src/farmbench/engine/input-market.ts]]:920-932); delivery prepaid→inventory (input-market.ts:1076-1092); application fertilizer/inventory ([[../../../src/farmbench/engine/crop-operations.ts]]:546-565). | source-verified |
| Invariants | State invariants every tick ([[../../../src/farmbench/engine/state/invariants.ts]]:3); nutrient mass balance per soil flux ([[../../../src/farmbench/engine/soil.ts]]:652). | source-verified |
| NAV | Inventory and liabilities in `NavBreakdown` ([[../../../src/farmbench/engine/scoring.ts]]:70-116). | source-verified |
| Persistence | Soil P/K pools live in `FarmState` and are re-read next tick ([[../../../src/farmbench/engine/agronomy.ts]]:1375). | source-verified |
| Second season | P/K pools and stratification persist; no year-scoped reset of the pools. | source-verified |
| Economic reconciliation | Sufficiency/response magnitudes are provisional; no committed P/K response benchmark ([[../../../lat.md/nutrient-herd-detail.md]]:19). | source-verified (absence) |

## Source-derived arithmetic

- Corn reference removal is 0.40 lb P₂O₅ and 0.30 lb K₂O per bu (nutrient-demand.ts:300-301). At P 60 ¢/lb and K 55 ¢/lb, a 200 bu/ac crop removes ≈ 80 lb P₂O₅ (≈ 4,800 ¢) and 60 lb K₂O (≈ 3,300 ¢).
- This shows the magnitudes are non-trivial; it does not prove a return, because the yield response to added P/K is provisional.

## Stage verdict

**Partial.** Accounting, invariants and persistence are supported; **economics are not evidenced** (PK-4), and a fixed-seed 365-day run was not executed.
