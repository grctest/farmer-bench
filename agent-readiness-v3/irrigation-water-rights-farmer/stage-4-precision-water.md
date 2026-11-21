# Stage 4 — Precision water

Per-zone VRI multipliers, fertigation pairs, and sensor advice vs hidden moisture (`prompt` section 3.4; `lat.md/land-water#Farm utilities`, `lat.md/precision-agronomy#Variable rate`, `lat.md/crops#Precision imagery and decision support`).

## Intended behavior

`lat.md/land-water:57`: `[[src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation]]` stores bounded per-zone multipliers and `variableIrrigationFactor` scales effective water; `set_variable_irrigation` and `schedule_fertigation` expose variable-rate and paired passes; `[[src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice]]` proposes a pass from bounded seeded moisture whose error shrinks with a soil probe, never publishing exact hidden moisture.

## What works now (seed 1)

- **Sensors advice is real and hidden truth stays hidden.** `sensorIrrigationAdvice` (`sensor-irrigation.ts:64`) returns `advisedMm`, noisy `observedMoistureMm`, `noiseMultiplier`, `confidencePct`; day-1 probe gave `confidencePct 0` with no probe, which is the expected `BASE_MOISTURE_ERROR_MM = 12` reading.
- **VRI is reachable, but only after creating zones.** `set_variable_irrigation` (`crop-animal-expansion.ts:191`) calls `setVariableIrrigation`, which validates zone ids against `field.managementZones`/`field.zones` (`variable-irrigation.ts:141-152`). A fresh standard field has no zones, so the first probe returned `VALIDATION_ERROR`. After `soil_test({sampling_mode:'precision_grid'})` created three `managementZones` (Z-01..Z-03, 13.333 ac each; `field-work.ts:778-822`), the same call returned `OK` and stored `[{Z-01:1.4},{Z-02:0.7},{Z-03:0.7}]`. `apply_imagery_prescription` also writes through this seam and is documented as "Rejected when no management zones exist" (`src/farmbench/tools/registry/imagery.ts:56-57`).
- **Fertigation books both work orders.** `schedule_fertigation` (`crop-animal-expansion.ts:280`) creates an irrigation and a fertilizer work order. Probe with `productId 'fertilizer-n'` after `order_input` delivery returned `OK {irrigationId:'WO-002', fertilizerId:'WO-003'}`; the irrigation order later completed and the fertilizer order went `active`.
- Fallback schemas expose the water arguments: `set_variable_irrigation` has `rates`, `schedule_fertigation` has `mm`/`productId`/`rateLbPerAcre`, `schedule_irrigation` has `fieldId`/`mm` (`src/farmbench/tools/input-schema-fallbacks.json`); native callers are not collapsed to `['action']`.

## What is broken or missing now

- **IW-04: per-zone settlement is dead code.** `settleVariableIrrigation` and `withIrrigationSettlement` (`variable-irrigation.ts:92-127`) have no callers outside their own file. `applyIrrigateCompletion` uses the acreage-weighted whole-field mean `variableIrrigationFactor(field)` (`water-rights.ts:840`), and `field.vriSettlement` stayed `undefined` in the probe after setting three different factors. Three zones at 1.4/0.7/0.7 produce the same field-average water as a uniform ~0.93; a starved zone is never individually watered. `lat.md/land-water:57` and `lat.md/crops:71-73` still describe per-zone settlement. This is v2 PA-5, re-verified still open.
- **IW-07: zones created for VRI are invisible to the zone read tool.** After `soil_test precision_grid` created `managementZones`, `get_management_zones` (`advanced-systems.ts:1502`) returned `zoneCount:0, zones:[]` because it reports realism `field.zones` only. `get_field_status` did surface `zoneCount` from the management-zone seam, so the two tools disagree.
- **IW-08: fertigation partial commit.** The handler books irrigation first and fertilizer second; on fertilizer failure (e.g. `INSUFFICIENT_INVENTORY`) it returns the surviving state with the irrigation order already present (`crop-animal-expansion.ts:289-305`). Probe before delivery: `INSUFFICIENT_INVENTORY` yet the irrigation order remained in `workOrders`. This is v2 PA-16, re-verified.
- Zone creation is not named at failure time: `set_variable_irrigation` returns a bare `VALIDATION_ERROR {}` with no `enablingTool` pointing at `soil_test {sampling_mode:'precision_grid'}`.

## Exact fixes

1. Wire per-zone settlement: in `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:835-890`), call `settleVariableIrrigation(field, appliedMm)` and write the result with `withIrrigationSettlement`, applying each zone's `effectiveMm` to that zone's soil-water seam; keep `variableIrrigationFactor` only as a legacy whole-field fallback. If per-zone soil water cannot be represented, rename the helper to `wholeFieldIrrigationFactor` and correct `lat.md/land-water:57` and `lat.md/crops:71-73` instead of claiming per-zone behaviour.
2. Make `get_management_zones` union `field.zones` and `field.managementZones` in `src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool.invoke` so VRI zones are observable.
3. Make `schedule_fertigation` transactional: stage both work orders, and on fertilizer failure return the pre-call state with a `NEEDS_INPUT_DELIVERY` code naming `order_input`; add the zone prerequisite to `set_variable_irrigation`'s failure payload.
