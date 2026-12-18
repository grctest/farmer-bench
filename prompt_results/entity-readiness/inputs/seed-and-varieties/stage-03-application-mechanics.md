# Stage 3 — Application mechanics (`seed-*` / variety ids)

Persona: seed `1`, `realism_v1`, canonical opening `standard`, 365-day horizon.
Evidence class: **source-verified**; runtime not re-probed.

**Stage result: Partially functional.** `seedPopulationForCrop` / `seedRateSeedsPerAcre`
set the seeded population and `varietiesForCrop` / `rankVarieties` feed a real
stand effect; application mutates persisted crop state and consumes seed once.
Three gaps: five crops have no variety row (S-1), a wrong-crop **catalog** variety
is accepted at planting and changes the yield factor (S-5 High), and flower
population bands never become a persisted stand target (FLW-02).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `plant_field` (`field_work`, `'*'`), `get_variety_ranking`, `get_seed_population_guide`; schema admits `cropId`, `variety`, `seedUnits`, `seedLotId`, `targetPopulation*`, `populationFactor` (ignored). |
| Reachable | Pass | Plant order binds a capable machine/operator or queues with `activate_work_order`; seed inventory required when a catalog is attached. |
| Executed | Pass | `createPlantingWorkOrder` → `maybeActivateCropWorkOrder(requireRunnable: true)` → seed gate → `consumeSeedInventoryForPlantOrder`; scheduler activates queued orders. |
| Effective | **Partial** | Population factor and variety yield factor reach `yieldPotential` and stand GDD; but S-5 misroutes a foreign-crop catalog variety and FLW-02 leaves flower stand target unset. |
| Observable/recoverable | Pass | `seedPopulationOutcome` refusal, `population_out_of_band` warning, `UNKNOWN_VARIETY` with available ids, `get_variety_ranking`. |
| Settled/durable | Pass | `seed` debit / `inventory` credit once per work order via persisted `workOrderIds`. |
| Repeatable/economical | Pass (support) | Second order consumes a fresh work-order id; economics not proven (Stage 8). |

## Complete trace

| Lane | Source-verified detail | Evidence class |
|---|---|---|
| Public tool/action + schema | `field-work.ts#fieldWorkToolEntries` `plant_field` order 11, phase `'*'`, `schemaWithExtraArgs('plant_field','field_work', ZONE_SCOPE_PROPERTIES)`; recorded keys include `variety`, `varietyId`, `seedUnits`, `seedLotId`, `seedSkuId`, `targetPopulation`, `targetPopulationPerAcre`, `populationFactor`, `cropId`, `fieldId`. | source-verified |
| Registration + availability | `registry.ts#TOOL_REGISTRY` spreads `fieldWorkToolEntries` (line 153) once; `availableToolsForState` phase/domain filter; `registry-work-order-planting.ts#createPlantingWorkOrder` is the handler. | source-verified |
| Handler | `registry-work-order-planting.ts` lines 777–825: `registeredVarieties = varietiesForCrop(crop.id)`; `catalogVariety` looked up by id **only** (no `crop_id` check) → S-5; `varietyEffect = { varietyId, varietyYieldFactor, varietyGddTarget }`; zoned path at 829–839. Seed rate from `effectivePlantingSeedRate(crop)` (catalog), `seedRateSeedsPerAcre`, `seedPopulationOutcome` 20% floor, `seedPopulationBandFor` target plausibility, `resolveSeedInventory`, `seedLotId` crop-identity gate at 1194–1207. | source-verified |
| Engine mutation | `engine/crop-completion.ts#applyPlantCompletion`: `yieldPopulationFactor = planterPopulationFactor × typical_final_stand_fraction`; `annualYieldPotentialPerAcre` multiplied by `effectData.varietyYieldFactor` (line 1065) and variety-sensitised stress weights (1077–1099); `createCropStand` at 1117 with `gddTarget = clampVarietyGddTarget(effectData.varietyGddTarget, crop.gdd.to_maturity_c_days)` and `targetPlantsPerAcre` only from caller or canola (1134–1138) → FLW-02. Zoned mirror: `engine/crop-zones.ts#createZoneStand` lines 501–560 (same caller-only target). | source-verified |
| Scheduler/Night caller | `maybeActivateCropWorkOrder(requireRunnable: true)` binds resources at booking; `engine/scheduler/index.ts` lines 1440–1470 activates a queued `plant_crop` order and calls `consumeSeedInventoryForPlantOrder` before completion; `engine/tick.ts#runTick` runs `scheduler` then `agronomy` in canonical order. | source-verified |
| Persisted state + invariants | Stand fields (`varietyId`, `populationFactor`, `targetPlantsPerAcre?, emergedPlantsPerAcre, gddTarget`) on `FieldState.cropStand`; `inputMarketSeedConsumption.workOrderIds` makes consumption at-most-once; `assertStateInvariants#assertCropStands`, `#assertWorkOrders`, `#assertUniqueIds`, `#assertLedger`. `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` = 600 and `#stageForStandGdd` are live stage authorities (called at `phenology.ts` line 761, `crop-zones.ts` 790, `agronomy.ts` 279). | source-verified |
| Observation/alert | `get_variety_ranking` ranks engine + catalog rows; `get_seed_population_guide` publishes bands; `get_crop_guide` publishes engine variety ids/GDD; `population_out_of_band:<n>:<min>_<max>` warning on the work order. | source-verified |
| Ledger/NAV settlement | `postPlantingSeedExpense` debits `seed` and credits `inventory` with consumed lot value (or provisional seed cost); `scoring.ts#computeNav` counts growing crops via `growingCropValueCents` and `FORCED_LIQUIDATION_HAIRCUTS`. | source-verified |

## Evidence matrix

| Claim | Exact source symbol / file | Evidence class | Verdict |
|---|---|---|---|
| `seedRateSeedsPerAcre` converts lb/bu to seeds/acre; `seedPopulationForCrop` computes planted/final-stand and acceptance | `catalog/seed-populations.ts#seedRateSeedsPerAcre`, `#seedPopulationForCrop`, `#assertSeedPopulations` | source-verified | Pass |
| `varietiesForCrop` / `rankVarieties` are live ranking paths | `engine/varieties.ts#varietiesForCrop`, `#rankVarieties`, callers `registry-work-order-planting.ts` 778/1747, `observability.ts` 1808, `crop-completion.ts` 429 | source-verified | Pass |
| Correct rate/variety changes persisted yield potential and stand | `engine/crop-completion.ts#applyPlantCompletion` lines 950–1138; `engine/crop-zones.ts#createZoneStand` 501–560 | source-verified | Pass |
| Seed consumption is at-most-once per work order | `input-market.ts#consumeSeedInventoryForPlantOrder` (`workOrderIds`), `registry-work-order-planting.ts` 1673–1681 | source-verified | Pass |
| Five crops have no variety row in either source | `engine/varieties.ts#VARIETIES` crops (8) ∪ `varieties.json` crops (9), vs `catalog/schemas.ts#CROP_IDS` (17) | source-verified | **S-1 (Medium)** |
| Wrong-crop catalog variety accepted at planting and applied to yield | `registry-work-order-planting.ts` 779–825 (no `crop_id` guard), 1411; `crop-completion.ts` 1065 | source-verified | **S-5 (High)** |
| Flower population band never sets persisted stand target | `crop-completion.ts` 1134–1138, `crop-zones.ts` 558–560; `seed-populations.ts#SEED_POPULATION_BANDS` has flower rows used only for acceptance | source-verified | **FLW-02 (Medium)** |

## Findings touching this stage

S-1 (Medium), S-5 (High), FLW-02 (Medium). Exact fixes and regressions in
[findings-and-fixes.md](findings-and-fixes.md).
