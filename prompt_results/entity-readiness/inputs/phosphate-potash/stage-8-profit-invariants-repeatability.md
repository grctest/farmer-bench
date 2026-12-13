# Stage 8: Profit, invariants and repeatability

Entities `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | Purchase (`src/farmbench/engine/input-market.ts:920-932`), delivery (`:1076-1092`), application (`src/farmbench/engine/crop-operations.ts:598-617`). | source-verified |
| No double count | Application consumes lot book value; a partial lot keeps the remainder (`src/farmbench/engine/crop-operations.ts:824-848`). | source-verified |
| Invariants | `assertStateInvariants` each tick; nutrient mass balance per flux (`src/farmbench/engine/soil.ts:652`); reservation invariant (`src/farmbench/engine/state/invariants.ts:940-967`). | source-verified |
| NAV | `NavBreakdown` carries `inventory`, `prepaidExpenses`, `obligations`, `debt`, `total` (`src/farmbench/engine/scoring.ts:69-116`). | source-verified |
| Survives tick | Soil, inventory and orders live in `FarmState` and are re-read each agronomy tick (`src/farmbench/engine/agronomy.ts:1404-1414`). | source-verified |
| Second season | Application records carry year/day (`src/farmbench/engine/crop-operations.ts:793-794`); P/K pools persist. | source-verified |
| Economics | No committed P/K response calibration; sufficiency is provisional (`src/farmbench/engine/crop-nutrients.ts:158-188`). | source-verified (absence) |

## Source-derived arithmetic

- 100 lb/ac P₂O₅ costs 100 × 60 ¢ = **6,000 ¢/ac**; 100 lb/ac K₂O costs 100 × 55 ¢ = **5,500 ¢/ac** before multipliers (`src/farmbench/catalog/data/products/fertilizer.json:21, 33`).
- Corn at 200 bu/ac removes 80 lb P₂O₅ and 60 lb K₂O (`src/farmbench/engine/nutrient-demand.ts:296-302`), so a maintenance rate is meaningful and an omission is visible in the pools over successive crops.
- Runoff only bites above 12 kg/ha P and 90 kg/ha K (`src/farmbench/engine/soil.ts:1355-1357`), and the heavier opening textures start at K 130-150 kg/ha (`:172-186`), so K runoff is reachable in year one while P needs accumulation.
- This bounds magnitudes; it does **not** prove a positive return.

## Trace

- Public tools: `order_input`, `fertilise_field`, `get_nav_breakdown`.
- Settlement: `placeInputOrder`, `deliverDueInputOrders`, `applyFertilizerWorkOrder`.
- Scheduler/Night: `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1703-1705`); finance Night composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- Persisted state/invariants: ledger, inventory, soil, work orders.
- Observation/NAV: `computeNav` / `scoreFarmRun` (`src/farmbench/engine/scoring.ts`).

## Findings

- **PK-7 (Medium):** economics not evidenced (provisional response, no committed fixed-seed P/K benchmark).

## Stage verdict

**Partial.** Technical durability and accounting are supported; **economic viability is not evidenced**. No fixed-seed 365-day run was executed, so terminal-state reachability is reasoned from source, not probed.
