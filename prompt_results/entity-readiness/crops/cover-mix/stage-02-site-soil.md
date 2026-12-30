# Stage 2 — Site and soil: best and worst ground

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| Soil class yield multiplier read | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` (used in `crop-completion.ts#applyPlantCompletion`, `crop-zones.ts#plantZone`) | source-verified |
| pH quality factor applied | `src/farmbench/engine/soil.ts#phQualityFactor` (wired into `agronomy.ts` daily `nutrientQuality`) | source-verified |
| Trafficability gate on planting | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `registry-work-order-planting.ts#createZonedPlantingWorkOrder` `FIELD_NOT_TRAFFICABLE` | source-verified |
| Compaction/stone read into quality | `compactionYieldFactor` / stone load in `observe-views.ts` / harvest; not a hard cover gate | source-verified |
| Rotation interval 0 (no mandatory gap) | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS.cover_mix = 0` | source-verified |
| Preceding `cover_mix` → +2 % rotation quality | `crop-quality.ts#refinedRotationQualityFactor` (`last === 'cover_mix'` × 1.02, except canola successor) | source-verified |
| Preceding `cover_mix` → −0.05 weed pressure | `crop-quality.ts#rotationWeedPressure` (`legumeBefore ? -0.05 : 0`) | source-verified |
| Attribution to biomass | Whole-field rotation effects key on `field.fieldHistory` written at termination (`withFieldHistoryOncePerCropYear`) with value `38 × biomassFraction` | source-verified |
| Rotation quality for zoned successor | `crop-quality.ts#rotationPenaltyForZone` reads `zone.priorCropHistory` written by `crop-zones.ts#terminateZoneCover` | source-verified |

## Trace

- **Tools:** `plant_field` (soil gates), `terminate_crop` (writes the history record), `get_field_status` (soil class multiplier, compaction, stone load).
- **Plant gates:** zoned planting rejects `FIELD_NOT_TRAFFICABLE` when `!field.trafficable || soilTrafficabilityReason !== 'trafficable'` unless `trafficOverride`; whole-field path delegates to zoned when zones exist.
- **Interseed seam:** `src/farmbench/engine/intercropping.ts#plantIntercrop` only checks `fishPondForField`, cash and an existing un-terminated intercrop: it does **not** check trafficability, pH, compaction or stone (finding: site gates bypassed on the companion path).
- **Engine mutation:** rotation factor feeds `managementQuality` in `agronomy.ts` and `refinedRotationQualityFactor` in `crop-completion`; no separate soil mutation.
- **Persisted state:** `FieldState.fieldHistory` (whole-field) and `zone.priorCropHistory` (zoned).
- **Observation:** `get_field_status` publishes `soilClassMultiplier`, `compaction`, `stoneLoad`, `stoneCeiling`; `get_soil_report`.
- **Ledger/NAV:** none.

## Gaps

- `plant_intercrop` ignores all soil/trafficability/pH/compaction/stone gates.
- Rotation +2 % / −0.05 is keyed on history, not on measured biomass magnitude: a zero-biomass terminated stand still writes `cover_mix` history (value 0) and earns the +2 %/ −0.05 for the successor (F2-adjacent).
- Zoned termination writes `priorCropHistory` with planting-year index (`zone.plantingYear`), which can mis-date a spring-terminated autumn-planted cover.

**Verdict: Partially functional.** Soil quality is read on the `plant_field` path and rotation memory is live, but the interseed path bypasses the site gates and the rotation credit is presence-based rather than biomass-weighted.
