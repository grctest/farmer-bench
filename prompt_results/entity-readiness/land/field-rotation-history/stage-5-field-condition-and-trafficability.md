# Stage 5 — Field condition and trafficability

**Verdict: Partially functional (source-verified).** Trafficability, wetness stress, erosion and runoff are live and observable; the planting frost gate ignores the per-field frost-pocket microclimate even though the agronomy tick uses it.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Wetness ceiling 0.85 (and WFPS 0.75) | `soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION:404`, `TRAFFICABILITY_MAX_WFPS:412` | source-verified |
| Trafficability reason | `soil.ts#soilTrafficabilityReason:466-476` (frozen / saturated / trafficable) | source-verified |
| Trafficability gate before work | `registry-work-order-planting.ts:921,1901`; `registry-work-orders.ts:1100`; `hire-contractor.ts:350`; `coop-system.ts:1110,1341` | source-verified |
| Soil `waterStress` live path | `soil.ts#waterStress:673`; `agronomy.ts:1982` (`legacyWaterQuality: 1 - waterStress`) into `etWaterQualityFactor` | source-verified |
| Flux update | `soil.ts#updateSoilWithFlux:521`; called by `agronomy-field-weather.ts` | source-verified |
| Erosion and runoff | `soil.ts#erosionLossKgHaPerYear:1246` (live in agronomy `:1541`); `#phosphorusPotassiumRunoffKgHa:1435` (advisory in `observe-views.ts:5622`) | source-verified |
| Compaction/stone surfaced before work | planting warnings (`registry-work-order-planting.ts:397-401`), `get_field_status` (`observability.ts:668-685`) | source-verified |
| Frost-pocket/hail microclimate in the agronomy tick | `agronomy-field-weather.ts:137-154` (`fieldWeatherForField`, `frostPocketOffsetForProfile`), `agronomy.ts:1829-1831` (hail multiplier) | source-verified |
| Frost-pocket microclimate in the planting gate | `registry-work-order-planting.ts#plantingFrostAssessment:174-213` uses regional `dailyWeather` + protected `frostBufferC`, not the field profile | source-verified (defect) |
| Published in `get_field_status` | `observability.ts:672` (`trafficabilityReason`), `:682-690` (compaction/stone), `:940` (`frostPocketOffsetC`), `:600-620` (drainage/erosion), water-filled pore space | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public write | `plant_field`, `start_work_order` (till/irrigate/etc), `install_tile`, `set_field_microclimate` |
| Engine | `isTrafficable`, `soilTrafficabilityReason`, `updateSoilWithFlux`, `waterStress`, `erosionLossKgHaPerYear`, `frostPocketOffsetForProfile` |
| Scheduler/Night | agronomy tick (`agronomy-field-weather.ts`) each tick; erosion debited in Night |
| Persisted state | `field.soil`, `field.trafficable`, `field.erosionLossKgHa`, `field.compaction`, `field.stoneLoad` |
| Observation | `get_field_status` trafficability/compaction/stone/erosion/frost pocket; `get_field_microclimate` |
| Ledger/NAV | erosion and compaction feed soil-quality NAV and yield |
| Findings | FH-07 (frost-pocket gate gap) |

## Notes

- `soilTrafficabilityReason` reports only `frozen`/`saturated`/`trafficable`; crusting/compaction/stone are yield/warning mechanics rather than trafficability reasons (consistent with the implementation, a gap only relative to the prompt's "worst condition" wording).
- `phosphorusPotassiumRunoffKgHa` is a read-only advisory projection, not a settlement input.
