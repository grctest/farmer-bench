# Stage 2 — Site and soil: best and worst ground (pumpkin)

Verdict: **Partially functional**. Soil physics, pH, trafficability, compaction, drainage and rotation are live and observable; stone penalty and apiary-adjacency observability are not pumpkin-specific. Finding IDs: PF-10, PF-05.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Soil class yield multiplier read by crop path | Pass | `engine/soil-grading.ts#soilClassYieldMultiplier` 61-83; `crop-completion.ts:489,581,652` sets `stand.soilClassMultiplier`; `yield.ts#yieldPotential` 9-20 | source-verified |
| `phQualityFactor` read by crop path | Pass | `engine/soil.ts#phQualityFactor` 687; `agronomy.ts:1303`, `nutrient-demand.ts#cropUptakeShapes:618` | source-verified |
| `isTrafficable` / `soilTrafficabilityReason` shown pre-commit | Pass | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `tools/registry/observability.ts#getFieldStatus:253,269` publishes `trafficable` and `trafficabilityReason` | source-verified |
| Compaction state shown and priced | Pass | `observability.ts:271` `compaction`; `crop-completion.ts:921-949` `soilGradingQualityFactor` consumes compaction | source-verified |
| Stone penalty read for pumpkin | Fail | `soil-grading.ts#STONE_SENSITIVE_CROPS:173-176` = {potato, sugar_beet}; `crop-completion.ts:915-919` sets `stoneLoad=undefined` for pumpkin (PF-10) | source-verified |
| Elevation / frost-pocket microclimate | Partial | `weather.ts#fieldWeather`, `spatial/weather-field.ts#hailSwathForDay`/`cellWeatherInputs` exist; per-field `microclimate` read for drydown only (`crop-completion.ts:826-837`); no explicit frost-pocket field attribute in `get_field_status` | source-verified |
| Per-field rain / hail variation | Pass | `observability.ts:273-278` `rainMmLast24h/48h`, `seasonPrecipMm`; `weather.ts#hailDamageForField`, `fieldWeather` feed `stand.hailDamagePct` (`:300`) | source-verified |
| Rotation interval 2 penalises preceding pumpkin | Pass | `crop-quality.ts#ROTATION_INTERVAL_YEARS` 525-541 (`pumpkin:2`), `#rotationPathogenPressure` 567+, `#refinedRotationQualityFactor`; `observability.ts:318-324` publishes `fieldHistory` | source-verified |
| Legume N credit / rotation quality bonus | Pass | `crop-zones.ts#legumeNCreditForCrop` (crops.md:41); `nutrient-demand.ts#cropNitrogenFixationFraction`; `soil.ts#coverCropNitrogenCredit` in `crop-operations.ts#applyFieldOperationCompletion` (crops.md:47) | source-verified |
| Agent can see/avoid downwind apiary at bloom spray | Fail/get_field_status | `weather.ts#driftSetbackDistanceM`/`driftDepositionFactor`, `bees.ts#beeHazardYieldFactor` (crop-quality.ts:841) exist; `get_field_status` has no apiary adjacency or drift setback field; `beeHazardLoss` is only revealed after harvest (`crop-completion.ts:1209`) (PF-05) | source-verified |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (`observe` domain, `phase '*'`, `field_ids[]`/`fieldId`, `include_zones`); `set_tillage_system`, `record_crop_plan`, `get_field_budget` (tillage/plan tools in `tools/registry/farm-plan.ts`, `tools/registry/crop-animal-expansion.ts`); `manage_bees action:place` (apiary adjacency input, `tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`).
- **Registration/availability predicate.** `observabilityToolEntries` spread at `tools/registry.ts:116`; availability gated by phase only; apiary tools gated by domain (`tools/livestock/index.ts`).
- **Handler.** `getFieldStatus.invoke` maps each field to soil/stand/history/water rows (`observability.ts:222-363`); soil class set at planting (`crop-completion.ts:489`).
- **Engine mutation.** None from read tools; `set_tillage_system` writes `field.tillageSystem` (observability.ts:310), `applyFieldOperationCompletion` applies residue/compaction (`engine/crop-operations.ts`).
- **Scheduler/Night caller.** `createAgronomySystem` (`engine/agronomy.ts`) runs the per-tick field pass consuming soil and weather; `createSoilSystem`-equivalent logic in `soil.ts#updateSoilWithFlux`.
- **Persisted state + invariants.** `FieldState` holds `soilClass`, `compaction`, `stoneLoad`, `drainage`, `fieldHistory`, `lime`; `assertStateInvariants` checks field ids, soil-test ids (`invariants.ts:329`), compaction/stone bounds (`invariants-foundation.ts:59`).
- **Observation/alert.** `get_field_status` publishes the soil block and history; `soilTrafficabilityReason` explains blocked work; no downwind-apiary alert.
- **Ledger/NAV settlement.** `scoring.ts` includes environmental soil-quality adjustments (CHANGELOG line 20, committed-artifact); stone/compaction flow into `soilGradingQualityFactor` → lot `valueCentsPerUnit`.
- **Source symbols.** `engine/soil.ts#phQualityFactor:687`, `#isTrafficable`, `#soilTrafficabilityReason`; `engine/soil-grading.ts#soilClassYieldMultiplier:61`, `#STONE_SENSITIVE_CROPS:173`; `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525`; `tools/registry/observability.ts#getFieldStatus:182`.
- **Evidence class.** source-verified; CHANGELOG soil-NAV adjustment is committed-artifact context only.
