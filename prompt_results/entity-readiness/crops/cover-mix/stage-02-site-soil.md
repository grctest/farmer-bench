# Stage 2 — Site and soil: best and worst ground

**Result: partially functional** (soil truth is shared and live; the "best/worst
ground" decision is not published as a cover-mix-specific read, and the rotation
carryover is a crop-id flag rather than a biomass attribution).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| Texture → field capacity / wilting point / infiltration / conductivity | `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour` | source-verified |
| pH quality factor | `src/farmbench/engine/soil.ts#phQualityFactor` (line 754) | source-verified |
| Trafficability gate + reason | `src/farmbench/engine/soil.ts#isTrafficable` (line 684), `#soilTrafficabilityReason` (line 466) | source-verified |
| Compaction / stone yield drag | `src/farmbench/engine/soil-grading.ts#compactionYieldFactor` (line 213); stone penalty in harvest quality overlay | source-verified |
| Denitrification / mass balance | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |
| Rotation interval 0 for cover_mix | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (line 1695) | source-verified |
| +2% quality after cover_mix | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (lines 667–672) | source-verified |
| −0.05 weed pressure after cover_mix | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` (lines 1763–1774) | source-verified |
| Biomass-scaled N on whole-field termination | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (lines 1467–1491) | source-verified |

## Complete trace

- **Exposed/Reachable:** soil factors are read through `get_field_status`
  (`src/farmbench/tools/registry/observability.ts#getFieldStatus`) and
  `fieldDecisionProjection` (`src/farmbench/engine/observe-alerts.ts`); the
  plant/terminate work-order bookings apply `isTrafficable` (wet/frozen ground
  refuses field work) and publish `soilTrafficabilityReason` on refusal.
- **Executed/Effective:** `createSoil` seeds texture-based water/nutrient/pH;
  `updateSoilWithFlux` moves water and nutrients; `dailyDenitrificationLossKgHa`
  and `nutrientMassBalance` reconcile pools. Radish compaction relief is modelled
  on whole-field harvest completion of a cover_mix stand
  (`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`,
  `compaction: (field.compaction ?? 0) * 0.7`) — but that branch is only reachable
  internally because `harvest_field` refuses null-price crops (stage 9).
- **Observable/recoverable:** pH, trafficability and compaction are visible in
  field status; a wet/frozen refusal carries an enabling tool. However, there is
  **no cover-mix-specific "best ground / worst ground" projection** that folds pH,
  drainage and compaction into an interseeding recommendation; the agent must
  compose those reads itself.
- **Settled/durable:** rotation carryover persists in `fieldHistory`
  (`src/farmbench/engine/field-history.ts#rotationAcceptance`); `cover_mix` is
  accepted at planting with a zero interval.
- **Repeatable:** rotation factors are pure functions of the bounded 4-season
  history.

## Findings

- **CM-04 (Medium):** `refinedRotationQualityFactor` and `rotationWeedPressure`
  key the +2% / −0.05 solely on `last === 'cover_mix'`, ignoring the history row's
  `yieldPerAcre` (which `applyCoverTermination` does write as `38 × biomassFraction`).
  A winterkilled or never-terminated cover still grants the full carryover. Fix and
  regressions in `findings-and-fixes.md`.
- Ground-selection guidance is advisory-only; not a finding on its own because the
  soil truth and trafficability gates are live and disclosed.
