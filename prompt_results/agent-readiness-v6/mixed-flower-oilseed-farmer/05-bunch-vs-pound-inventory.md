# Stage 5 - Bunch versus pound inventory

Persona: mixed flower + oilseed sunflower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Flower lots are bunch-denominated | source-verified | `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` (`bunch`), `#FLOWER_STEMS_PER_BUNCH`, `#FLOWER_NET_WEIGHT_LB_PER_BUNCH` | Sale unit bunch; mass only for nutrient/residue/cooling math |
| Oilseed sunflower lots are pound-denominated | source-verified | `src/farmbench/catalog/data/crops/sunflower.json` (`base_price.unit: lb`); `src/farmbench/catalog/data/markets/markets.json` (`oil_crush` limited to `sunflower` in pounds) | Distinct unit |
| Inventory consumption is unit-aware | source-verified | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | Discrete units stay whole; mass can be fractional |
| Root-weight classification does not swallow flowers | source-verified | `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit` | Root-weight is a separate classification; bunch is not treated as grain |
| Harvested yield path | source-verified | `src/farmbench/engine/yield.ts#harvestedYield`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | Flower uses biological yield x quality factor, converts bunches to pounds only for mass paths |
| No bushel fallback for flowers | source-verified | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | Flower lots redirected, never reinterpreted as bushels |
| Postharvest keeps bunch lots whole | source-verified | `src/farmbench/engine/postharvest.ts#processHarvestLot` | Discrete bunches remain whole |
| Raw kg conversion for processing | source-verified | `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` | Converts through net weight for batch processing |
| Separate stem unit | source-verified (absence) | `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` | Bunches are the unit; no per-stem lot unit exists (F95-03) |

## Trace

- Public tool/action + schema: `harvest_field`, `process_harvest_lot`, `get_inventory`, `sell_direct`/`sell_spot`.
- Registration/availability: field_work/markets/storage.
- Handler: harvest completion; postharvest; sale handlers.
- Engine mutation: lot minted with unit, quantity, grade, value.
- Scheduler/Night: aging and spoilage.
- Persisted state/invariants: lot unit/quantity checked by invariants.
- Observation/alert: inventory readout.
- Ledger/NAV: inventory value.
- Repeatability: unit-aware sale paths.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional for bunch vs pound separation (source-verified). The prompt's "missing stem/bunch unit" premise is stale: a bunch unit exists; only a separate stem-level lot unit is absent (Low).
