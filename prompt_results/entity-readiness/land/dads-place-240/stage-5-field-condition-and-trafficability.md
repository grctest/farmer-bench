# Stage 5 — Field condition and trafficability (`dads_place_240`)

**Claim audited**: dry/trafficable/well-drained is best; waterlogged above `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, crusted/compacted/stony is worst; `isTrafficable`/`soilTrafficabilityReason`, live `soil.ts#waterStress`, `updateSoilWithFlux`, erosion and P/K runoff, frost-pocket/hail microclimate are read before work and published in `get_field_status`.

**Stage verdict**: **Fully functional**.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Trafficability threshold | `soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, `#soilTrafficabilityReason`, `#isTrafficable` | source-verified | Pass |
| Live water stress | `soil.ts#waterStress` called by `agronomy.ts` (`legacyWaterQuality`), `automation.ts` (moisture %), `spatial-nutrients-spray-health.ts` | source-verified | Pass |
| Water/nutrient flux | `soil.ts#updateSoilWithFlux` called by `agronomy-field-weather.ts#...` | source-verified | Pass |
| Erosion / runoff | `soil.ts#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa`, `#runoffForField` | source-verified | Pass |
| Microclimate / frost / hail | `observability.ts#get_field_microclimate`, `get_drainage_risk`; `frostEscapeProjectionFor` + `frostPocketOffsetForProfile` in `get_field_status`; `hailDamagePct`/`frostDamagePct` fields; `crop-kill-gates.ts#evaluateCropKillGates` | source-verified | Pass |
| Pre-work gate | `machinery-system.ts#...` uses `soilTrafficabilityReason`; `coop-system.ts` checks `isTrafficable` before booking field work | source-verified | Pass |

## Full trace

- **Public tools / actions**: `get_field_status`, `get_field_microclimate`, `get_drainage_risk`, `scout_field`, `set_field_microclimate`, field-work order tools.
- **Registration / availability**: `get_field_status` (observability order 1.5, `*`), microclimate/drainage reads registered in observability; all non-placeholder.
- **Handler → engine**: `isTrafficable` gates GDD accrual in `agronomy.ts`, machinery binding in `machinery-system.ts`, custom work in `coop-system.ts`; `updateSoilWithFlux` applies daily water/thermal flux; `waterStress` folds into quality.
- **Scheduler / Night**: frost/hail/drown kill gates resolve at Night through `crop-kill-gates.ts`; microclimate local weather feeds work-window verdicts.
- **Persisted state / invariants**: soil water/N/P/K bounded by invariant hub; `assertFieldChemicalState` guards chemical state.
- **Observation / alerts**: field status publishes trafficable flag, soil water/temp, texture, chemistry, frost/hail damage and frost-escape projection; dedicated microclimate and drainage-risk reads publish local weather and WFPS/ponding/blowout probability with `install_tile`/`repair_tile` enabling tools.
- **Ledger / NAV**: trafficability itself posts nothing; it gates work orders whose completions post costs/revenue. Erosion/runoff losses price into quality/runoff terms.
- **Evidence class**: source-verified.

## Notes

- `lat.md/crops.md` correctly labels `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` as advisory with no settlement caller; the live water-stress path is the ET-deficit `WATER_STRESS_KY`/`etDeficitYieldFactor` plus `soil.ts#waterStress` as a quality limiter. This matches source; no doc/helper drift found.
- For a dryland `dads_place_240` field (no pivot/home_yard feature) irrigation is not lazily granted (`water-rights.ts#parcelSupportsIrrigation` → false in `ensureFieldWater`), which is correct rather than a defect.
