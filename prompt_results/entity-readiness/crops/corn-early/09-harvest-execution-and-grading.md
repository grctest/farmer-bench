# Stage 9 - Harvest execution and quality grading (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Matched corn header | pass | `corn_header_8row` `crop_scope` includes `corn_early` (`src/farmbench/catalog/data/equipment.json:828`); `headerCoversCrop` is a scope membership test (`src/farmbench/engine/machinery.ts:984-989`); `headerMismatchAtOrder` refuses an incompatible header before booking (`harvest.ts:482-497`) |
| Combine configured/calibrated | pass | `checkMachineConfigure` (`machinery.ts:849`); `COMBINE_SETTING_WINDOWS` (`:1703+`); overdue combine calibration adds base rotor loss (`crop-completion-harvest.ts:1023-1031`) |
| `combineLossFromSettings` wired | pass | `crop-completion-harvest.ts:1047-1060`; prices concave/fan/ground speed/lodging, caps rotor loss 25% and cracked 0.5, dockage `price × cracked × 0.5` (`harvest.ts:340-412`) |
| `crackedGrainDockPct` | pass | `machinery.ts:1753`; cracked > 0.08 downgrades to `sample` (`crop-completion-harvest.ts:1380`) |
| `applyCombineLoss` symbol | **absent** | No such symbol exists in `src/farmbench/engine/harvest.ts`; the live path is `combineLossFromSettings` plus `combineQuantityFactor` (`crop-completion-harvest.ts:1061-1065`). Prompt-cited symbol drift only. See CE-19 | source-verified |
| Integer bushel quantities | pass | `harvestedQuantity: Math.max(0, Math.round(...))` (`crop-completion-harvest.ts:1421-1431`); `assertStateInvariants` sweeps safe integers |
| Inherited 56 lb/bu test weight | pass | `grainTestWeightBand` resolves through `marketCrop('corn_early')='corn'` (`crop-quality.ts:2754-2805`; `markets.ts:770-774`); realized weight persisted on the lot (`crop-completion-harvest.ts:1383-1388, 1445`) |
| Severe-moisture gate near 22% | pass at outlets | `assertLotSaleable` aliases corn_early -> corn and reads `elevator_severe_moisture_pct` 22 (`elevator.ts:446-504`); spot (`markets-tool-sell-spot.ts:477-514`), logistics (`logistics.ts:462`), marketing contracts (`marketing-contracts.ts:1206`), community, Night market (`market-system.ts:1638`) | source-verified |
| Grade and dockage persisted on the lot | pass | `grade` (worst of PHI/cracked/malting/disease/sprout/quality/moisture), `testWeight`, `harvestReport` with rotor/cracked/dockage fields (`crop-completion-harvest.ts:1446-1573`) |
| Nutrient export reconciled against soil pool | pass | `settleCropNutrientsAtHarvest` capped by pool (`crop-nutrients.ts:328-388`) |
| Rejected work rolls back, no phantom lot | pass | `BIN_FULL` requeues the order with the stand intact and posts no lot (`crop-completion-harvest.ts:680-737`); pre-maturity throws before mutation; `harvestToInventory` refuses unsellable/cover crops (`harvest.ts:808-816`) |
| 195 bu/ac ceiling bounds the lot | partial | `yieldPotential` uses `crop.yield_ceiling.quantity` 195 (`crop-completion.ts:1051-1059`); but `managementZoneYieldFactor` (0-200%) and the establishment bonus (up to 1.08) multiply it, so a settled lot can exceed 195. Same for corn. See CE-13 |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `harvest_field` -> `createHarvestWorkOrder` | settings validated by `parseHarvestSettingFields` | source-verified |
| Availability predicate | phase `'*'` | standard | source-verified |
| Handler | `createHarvestWorkOrder` | mature stand, zone acreage, frost/header/hand-labour gates | source-verified |
| Engine mutation | `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` | lot mint, grade, moisture, ledger, nutrient settlement, harvest summary | source-verified |
| Scheduler/Night | `runScheduler` -> completion hooks; Night storage passes | once per order | source-verified |
| Persisted state/invariants | lot fields + `harvestSummaries` (unique `fieldId:cropId:yearIndex`, money reconciled), `machinery.machines[].grainTankBu` | durable |
| Observation | lot quality read `readGrainLotQuality`, harvest explain block (`observe-views.ts#harvestExplainView`) | advisory only |
| Ledger/NAV | harvest cost terms, repairs, inventory value | standard |
| Repeat path | second harvest in the same year on another field |

## Findings

- **CE-13 (Low)** - the catalog ceiling is a potential multiplier, not a hard lot bound.
- **CE-19 (Low)** - the prompt names `harvest.ts#applyCombineLoss`, which does not exist; the implemented path is `combineLossFromSettings` consumed in `applyHarvestCompletion`.

## Verdict

**Fully functional** (technical support) with a Low ceiling-clamp caveat.
