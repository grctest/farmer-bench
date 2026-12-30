# Stage 02 — Site and soil: best and worst ground

**Stage verdict:** Partially functional (F-09, Low).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify that the crop decision path reads soil-class multipliers, pH, drainage,
trafficability, compaction and stone penalties before commitment, that the
rotation interval is enforced and that a preceding `sunflower` /
`sunflower_flowers` raises `rotationPathogenPressure` (shared Sclerotinia seam),
and that the agent is shown the hive option.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Soil truth | `src/farmbench/engine/soil.ts#createSoil`, `#waterStress`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason`; texture → field capacity / wilting point | source-verified |
| Yield ceiling | `src/farmbench/engine/yield.ts#yieldPotential` applies `soilClassMultiplier`; compaction/stone paths are generic and reach `field.plowRequiredNext` / `field.stoneLoad` | source-verified |
| Rotation pathogen | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` gives `sunflower_flowers` the `sclerotinia` group with `sunflower`, `dry_bean`, `canola`, `cut_flowers`; `#rotationPathogenPressure` reads the host group; priced at `1 - 0.08 * pressure` in `soilMemoryYieldFactor`; published in `get_field_status` as `rotationPathogenPressure` | source-verified |
| Rotation interval | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` has **no** `sunflower_flowers` (or `cut_flowers`) row → `?? 1` fallback | source-verified (F-09) |
| Planting warnings | `src/farmbench/tools/registry-work-order-planting.ts#collectPlantingWarnings` emits `rotation_interval_short` and `plow_required` warnings; `diseaseIntervalInoculum` at order time | source-verified |
| Sclerotinia stage | `src/farmbench/engine/pests.ts#sclerotiniaAffectsCrop` includes the flower old-hand (via host table/catalog) and `sclerotiniaDiseasePressure` feeds the field readout | source-verified |
| Hive option | `get_field_status` publishes `pollinationPlan` before bloom and `pollination` at bloom, both with `enablingTool: manage_bees` (`src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`) | source-verified |
| Observation | `get_field_status` exposes `soil`, `soilClass`, `trafficable`, `soilWaterMm`, `soilTempC`, `trafficabilityReason`, `compaction`, `limeStatus`, `rotationPathogenPressure`, `sclerotiniaPressure` | source-verified |
| Ledger / NAV | Soil/rotation costs post through normal field operations; no site-specific ledger row | n/a |
| Invariants | Field/stand invariant checks cover soil, zone and crop stand | source-verified |

## Verified reality

- Best ground (well-drained, trafficable, adequate depth, correct pH) beats
  waterlogged, compacted, crusted, shallow, stony ground through the shared
  soil multipliers and `isTrafficable`.
- The shared Sclerotinia pathogen seam is live: a preceding `sunflower`,
  `dry_bean`, `canola` or `sunflower_flowers` raises
  `rotationPathogenPressure` and the readout.
- The crop has no declared rotation interval, so the "minimum years between host
  crops" rule cannot be expressed for it (F-09).
- The agent can see the hive requirement and the `manage_bees` enabling tool.

## Findings

- F-09 (Low) — `ROTATION_INTERVAL_YEARS` missing the flower row.
