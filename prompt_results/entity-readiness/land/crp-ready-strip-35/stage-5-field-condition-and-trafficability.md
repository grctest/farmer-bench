# Stage 5 — Field condition and trafficability

## Scope

Trafficability, soil water stress, erosion and P/K runoff, and the frost/hail microclimate gates and reads for `crp_ready_strip_35`.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Trafficability predicate | Pass | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` refuses frozen soil below 2 °C, plant-available water at or above `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, or WFPS at or above the live `TRAFFICABILITY_MAX_WFPS = 0.75`. `isTrafficable` delegates to the same predicate. | source-verified |
| Pre-commit gate | Pass | Planting checks `soilTrafficabilityReason` and `FIELD_NOT_TRAFFICABLE` (`tools/registry-work-order-planting.ts:921-931`); the generic work-order gate uses `isTrafficable` (`tools/registry-work-orders.ts:1100`); contractor tillage checks it. The option of a caller pass-through does not bypass the work-order gate. | source-verified |
| Water stress | Pass | `waterStress` is live in the agronomy water channel (`agronomy.ts:1982`) and in field diagnostics; the main yield limit is `etDeficitYieldFactor` via `etWaterQualityFactor`. For the C/clay-loam opening profile (182 mm water, 110 mm wilting, 260 mm field capacity), the available fraction is 0.48 and `waterStress` returns 0.52. | source-verified (arithmetic) |
| Soil flux | Pass | `updateSoilWithFlux` is the single live soil water/temperature writer (`agronomy-field-weather.ts#settleFieldWeatherAndSoil`), including quarter-day precipitation, ET and tile drainage. | source-verified |
| Erosion and runoff | Pass | `erosionLossKgHaPerYear` is called in `agronomy.ts:1541`; `phosphorusPotassiumRunoffKgHa` is reached through `runoffForField` and the get_erosion_status tool (`observability.ts:2694`). Both have live readers and work-order/agronomy consumers. | source-verified |
| Frost pocket / hail | Pass (engine), partial (read) | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` resolves the field microclimate and `frostPocketOffsetForProfile`; planting uses `plantingFrostAssessment`; agronomy uses hail damage and `evaluateCropKillGates`. `get_field_status` publishes stand frost/hail damage, frost-escape risk and forecast data, while the resolved microclimate itself is exposed by `get_field_microclimate` rather than by the primary field read. | source-verified |
| Observation | Partial | `get_field_status` publishes `trafficability`, `trafficabilityReason`, `soilWaterMm`, WFPS, compaction, erosion and water deficit. It does not publish the computed P/K runoff or full resolved microclimate row (CRP-12); those require dedicated tools. | source-verified |
| Ledger / NAV | None | Condition and trafficability are read/settlement inputs, not direct ledger postings. Soil-quality NAV is stage 4. | source-verified |
| Failure / recovery | Pass | A blocked work order returns a specific trafficability reason; a failed spray/harvest window names `WORK_WINDOW_CLOSED` and an enabling tool in `field-work.ts`; weather drains and repairs recover through the normal scheduler. | source-verified |

## Outcome

**Functional with observation gap.** The live condition gates are present and generally fail closed. The only shell-level gap is CRP-12: the primary field read does not surface the resolved runoff/microclimate values that the dedicated tools already compute.

## Findings referenced

CRP-12.
