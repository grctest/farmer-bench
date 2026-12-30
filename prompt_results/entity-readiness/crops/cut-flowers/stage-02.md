# Stage 02 — Site and soil: best and worst ground

## Scope

Well-drained, trafficable, pH-correct, friable soil vs waterlogged, compacted, crusted/stony soil; rotation memory and spray-neighbour awareness before a flowering-block spray.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_soil_report`, `get_field_status`, `get_zone_detail`; soil helpers in `src/farmbench/engine/soil.ts` |
| Reachable | pass | trafficability and soil-state are read before booking (`createHarvestWorkOrder` returns `FIELD_NOT_TRAFFICABLE`) |
| Executed | pass | `isTrafficable`, `soilTrafficabilityReason`, `phQualityFactor`, `waterloggingStressFactor` called from agronomy tick |
| Effective | pass | soil-class multiplier + planting fitness in `yieldPotential`; compaction dock `(1 - 0.2*compaction)` in `agronomy.ts`; waterlogging factor; `phQualityFactor` folds into nutrient/quality |
| Observable | pass | field status exposes soil, trafficability reason, compaction, stone load alerts |
| Settled/durable | pass | soil state persisted per field and zone |
| Repeatable | partial | rotation host group live; no `ROTATION_INTERVAL_YEARS` row for `cut_flowers` (F-10) |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `get_field_status`, `get_soil_report`, `get_zone_detail`, `scout_field` | source-verified |
| Schema | field status publishes `soil`, `trafficable`, compaction, `stoneLoad`; zone rows | source-verified |
| Registration | `src/farmbench/tools/registry/observability.ts`, `.../field-work.ts` | source-verified |
| Handler | `observability.ts#get_field_status` → `buildObservation` → `FieldObservation` | source-verified |
| Engine mutation | `createAgronomySystem` per tick: `updateSoilWithFlux`, drainage, crusting, compaction relief | source-verified |
| Scheduler/Night caller | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (quarter-day pass) | source-verified |
| Persisted state/invariants | `field.soil`, `field.compaction`, `field.stoneLoad`, `field.cropStand.cumulativeQuality`; validated by state invariants | source-verified |
| Observation/alert | `soilTrafficabilityReason`, stone-load alert (`observe-alerts.ts` ~1816–1850), water-stress alert via `waterStressKyDiagnostics` | source-verified |
| Ledger/NAV | soil tests/liming post to ledger via `applyLimeWorkOrder`/`applyFieldOperationCompletion` | source-verified |
| Exact symbols | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#phQualityFactor`, `#waterStress`, `#nutrientSufficiency`; `src/farmbench/engine/yield.ts#yieldPotential`; `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure`, `#ROTATION_INTERVAL_YEARS`; `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` | source-verified |

## Detail

- Worst ground: waterlogged (`waterloggingStressFactor`/`drainedWaterloggingFactor`), frozen or wet trafficability gate (`soil.ts#isTrafficable`, ~95% field-capacity threshold), compaction dock (20% per unit), stone dockage/quality factor (`soil-grading.ts#stoneQualityFactor`), crusting at emergence (`crustingEmergenceLossFraction`, `replantTriggered`).
- Rotation memory: `cut_flowers` is in the `sclerotinia` host group (`ROTATION_PATHOGEN_HOST_GROUPS`), so a preceding sunflower / dry bean / canola / sunflower_flowers raises `rotationPathogenPressure` and feeds harvest quality/settlement via `crop-quality.ts` (`cropQualitySaleOverlay` path line 712, `settlement` path 1957). `ROTATION_INTERVAL_YEARS` has **no** `cut_flowers` entry, so the interval silently defaults to 1 year (F-10).
- Sensitive neighbour: drift/adjacency gates are generic (`crop-interventions.ts#applySprayDriftComplaints`, `driftSetbackDistanceM`), not flower-specific; a flowering-block spray uses the same neighbour checks and bee-drift alert (generic).

## Status

**Pass with gap** — soil/trafficability/rotation-pressure live; rotation interval unpublished (F-10). Evidence: `source-verified`; runtime not probed.
