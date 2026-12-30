# Stage 2 — Site and soil: best and worst ground

## Scope

Verify that the crop decision path reads soil class, pH, trafficability, compaction, stone
load, frost pocket / hail exposure, and the 3-year rotation with the shared Sclerotinia
host group (sunflower ↔ dry bean), plus the legume-predecessor credit.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Soil-class yield multiplier reaches planting settlement | source-verified | `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`; `src/farmbench/engine/crop-completion.ts` (`soilClassMultiplier`) |
| `phQualityFactor` maps pH to a quality limit | source-verified | `src/farmbench/engine/soil.ts#phQualityFactor` |
| Trafficability gate and reason | source-verified | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason` |
| Compaction/stone state is carried and priced | source-verified | `soil.ts` compaction state; `crop-completion.ts` (`stone`/`bruise` handling) |
| Frost pocket / per-field hail | source-verified | `src/farmbench/engine/weather.ts#fieldWeatherProfileForField`, `#frostPocketOffsetForProfile`, `#hailDamageForField`; `agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Rotation interval 3 for dry bean | source-verified | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (`dry_bean: 3`) |
| Sunflower and dry bean share the Sclerotinia host group | source-verified | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`dry_bean: 'sclerotinia'`, `sunflower: 'sclerotinia'`, plus `canola`, `cut_flowers`) |
| Pathogen pressure raises with a host predecessor | source-verified | `crop-quality.ts#rotationPathogenPressure` (host-aware; consumed in `#refinedRotationQualityFactor` at 0.08 weight) |
| Pressure is published to the agent | source-verified | `src/farmbench/tools/registry/observability.ts` (`rotationPathogenPressure` in `get_field_status` decision projection) |
| Legume predecessor credit (+2 %) and canola exclusion | source-verified | `crop-quality.ts#rotationQualityCreditEligibleSuccessor`, `#refinedRotationQualityFactor` |
| Worst-ground frost / waterlogging / hail reach the stand | source-verified | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` |

## Trace

- **Exposed / Reachable** — `get_field_status` and `get_crop_guide`; field soil reads in
  `observe`.
- **Executed** — `createAgronomySystem` runs the per-tick pass that reads soil water,
  trafficability, stress and the rotation factor.
- **Effective** — soil class, pH, N-P-K sufficiency and rotation multiply the stand's
  quality/yield; shared host group raises `rotationPathogenPressure` after sunflower,
  canola or cut flowers; soybean/alfalfa/cover_mix add the +2 % credit except for canola.
- **Observable** — `rotationPathogenPressure` and the field decision projection publish
  the pressure and the next enabling tool.
- **Settled and durable** — rotation history is retained for the most recent four years
  (`field-history.ts#rotationAcceptance`).

## Verdict

**Fully functional** (source-verified). No runtime probe.
