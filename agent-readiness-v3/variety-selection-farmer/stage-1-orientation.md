# Stage 1 — Orientation

## Intended behavior

The agent must see, per field, the soil class that sets the yield ceiling, the compaction that changes establishment, and the stress/rotation history that a variety must survive. `lat.md/enterprise-economics#Varieties and soil grading` pins the class table and compaction uplift as the variety-facing soil model; `lat.md/crops#Soil` and `lat.md/crops#Crop quality and rotation memory` make soil state and rotation history the stress inputs. `lat.md/tools#Observations` says observations project fields and alerts without leaking hidden truth.

## What works now

- `get_field_status` is live and phase-`*` (`src/farmbench/tools/registry/observability.ts:91-197`). On seed 1 it returns F-001 with `acres: 40`, `trafficable: true`, `soilWaterMm: 140`, `soilTempC: 10`, `gddAccrued: 0`, `fieldHistory: []`, `plowRequiredNext: false`, zone/prescription/sensor notes.
- `get_soil_report` is live (`src/farmbench/tools/registry/observe.ts:755-994`). Probe returned `soilClass: 'B'`, `soilClassYieldMultiplier: 0.85`, `soilClassCeilingProvenance` (provisional), and a lime block with `status: 'none'`, `stale: false`, `reason: 'no_lime_application'`. The multiplier is built from the catalog-backed table in `src/farmbench/engine/soil-grading.ts:47-84`.
- The base observation's field view carries optional `compaction`, `soilNitrateKgHa`, `residueKgHa`, `amendmentCount`, and `intercropCompanion` when those seams exist (`src/farmbench/engine/observe.ts:648-683`).

## What is broken / missing now

1. **V-01 (High): the primary field-status tool omits the variety-relevant soil facts.** `get_field_status` builds its row at `src/farmbench/tools/registry/observability.ts:158-192` with water, temperature, GDD, crop, blight, quality, field history, plough flag, zones, prescriptions and sensor note — but no `soilClass`, no `compaction`, no `stoneLoad`. At seed 1 the raw field object has `soilClass: 'B'` and *no* `compaction` or `stoneLoad` keys at all (`probe-variety-2`). An agent following the prompt's stage-1 instruction with `get_field_status` alone cannot see the class or the establishment risks; it must independently discover `get_soil_report`.
2. **V-02 (Medium): no stress history is exposed.** The only history in `get_field_status` is `fieldHistory` entries of `{cropId, yearIndex, yieldPerAcre}` (`src/farmbench/tools/registry/observability.ts:171-177`). Nothing publishes prior water/nutrient/pest/thermal stress even though `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` prices weed seedbank, carryover, phosphorus stratification and erosion, and `src/farmbench/engine/observe.ts` does not surface those factors.
3. **V-03 (High, shared with stage 2): the ranking inputs are missing from orientation.** `get_variety_ranking` needs `remainingGdd` and `frostRisk`, but neither is published by `get_field_status`, `get_soil_report`, `get_crop_guide` (`src/farmbench/tools/registry/observability.ts:1002-1054`), or `buildObservation`. A stage-1 call with only `{ crop: 'corn' }` returned `VALIDATION_ERROR: "remaining season GDD must be finite and non-negative"` (`probe-variety-selection-farmer`).

## Exact fixes

- Add `soilClass`, `soilClassYieldMultiplier` (reuse `soilClassYieldMultiplier`), `compaction`, and `stoneLoad` to the row object in `src/farmbench/tools/registry/observability.ts:158-192`, with `?? null` for absent optional seams so legacy hashes and golden fixtures are unaffected.
- Publish a bounded `stressHistory` or `soilMemory` view from `buildObservation` (`src/farmbench/engine/observe.ts:648-683`) using the same inputs as `soilMemoryYieldFactor` (`src/farmbench/engine/yield.ts:209-218`), without revealing hidden per-day truth.
- Add `remainingSeasonGdd` and a numeric `frostRisk` to `get_field_status` or a new read helper, derived from `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, the crop's `gdd` target, and the active weather/forecast stream; point `get_variety_ranking` at that helper so its two arguments are no longer caller-guessed (fix for V-03).
