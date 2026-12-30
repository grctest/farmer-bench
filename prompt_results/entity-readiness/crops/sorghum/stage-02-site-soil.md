# Stage 2 — Site and soil: best and worst ground

**Outcome:** fully functional (source-verified). The sorghum decision path reads soil
class, pH, trafficability, compaction, stone and per-field weather variation, and the
stubble/mulch and rotation-memory seams are wired.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Soil class yield multiplier in `yieldPotential` | source-verified | `engine/yield.ts#yieldPotential`; `crop-completion.ts` `soilClassMultiplier` | pass |
| pH quality factor | source-verified | `engine/soil.ts#phQualityFactor`; applied through crop quality/observation | pass |
| Trafficability gate and reason | source-verified | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `crop-zones.ts`, work-order activation | pass |
| Compaction penalty | source-verified | `engine/soil.ts#compactionFactor`; crop stand/quality path | pass |
| Stone penalty | source-verified | `yield.ts` / `crop-completion.ts` harvest/quality path | pass |
| Per-field rain/hail variation | source-verified | `engine/weather.ts#dailyWeather`; `agronomy.ts` per-field sampling | pass |
| `MULCH_BONUS_CROPS` includes `sorghum` | source-verified | `engine/timing-curves.ts#MULCH_BONUS_CROPS` (line ~1145) | pass |
| Mulch/no-till residue credit reaches soil state | source-verified | `crop-operations.ts#applyFieldOperationCompletion`; `soil.ts#residueFateCreditForBiomass` | pass |
| Preceding sorghum/small grain raises pathogen pressure | source-verified | `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS.sorghum = 'sorghum_small_grain'`; `#rotationPathogenPressure` | pass |
| Rotation acceptance / favourable-rotation bonus | source-verified | `engine/field-history.ts#rotationAcceptance`; `yield.ts#continuousCornYieldFactor` (corn only) | pass |
| Stubble flag changes residue handling at harvest | source-verified | `crop-operations.ts` residue retention; `crop-quality.ts#harvestQualityOverlay` | pass |
| Sorghum vs corn on hot dry site visible to agent | source-verified | `yield.ts#etDeficitYieldFactor` (0.65 vs 1.3); `get_field_status` water-stress readout | pass |

## End-to-end trace

- **Tools**: `get_field_status`, `get_field_observation`, `soil_test`, `till`, `plant_field`.
- **Handler**: `tools/registry/observability.ts` read path; `crop-completion.ts#applyPlantCompletion`
  reads `soilClassMultiplier`, compaction, pH.
- **Engine mutation**: `soil.ts` water/nutrient state and compaction persist on the field.
- **Scheduler/Night**: agronomy pass folds soil water/nutrient stress into daily quality.
- **Persisted state**: `FieldState.soil` (texture, pH, compaction, water, nutrients).
- **Observation**: `get_field_status` exposes pH, nutrient sufficiency, trafficability and
  `soilTrafficabilityReason`.
- **Ledger/NAV**: no postings here beyond till/amend costs.
- **Invariants**: `assertStateInvariants`.

## Findings

- No sorghum-specific site/soil defect.
