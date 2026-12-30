# Stage 2 — Site and soil: best and worst ground

## What the source does

- **Soil physics**: `engine/soil.ts#createSoil` seeds texture-based
  field capacity/wilting point; `updateSoilWithFlux` moves water and nutrients;
  `waterStress`, `nutrientSufficiency` and `phQualityFactor` convert state into
  growth limits; `isTrafficable` gates fieldwork and `soilTrafficabilityReason`
  explains a block.
- **Yield/pH drag**: `soil.ts#phQualityFactor` is consumed in the agronomy
  nutrient-quality channel (`agronomy.ts`, `cropNutrients.nutrientQuality *
  phQualityFactor(soil.ph)`); lime staleness is priced by
  `soil-grading.ts#soilGradingQualityFactor` / `limeStalenessYieldFactor`
  (`LIME_STALE_DAYS_WITHIN_HORIZON`), with `soil_test` clearing the stamp.
- **Compaction/stones**: compaction projection in `observe-views.ts`
  (`compactionProjection`, settlementInput true) feeds tillage/rooting decisions;
  stone state is read on harvest for root crops and for stubble residue.
- **Mulch residue credit**: `timing-curves.ts#MULCH_BONUS_CROPS` includes
  `winter_wheat`; the +2.5% leg is consumed in the harvest/residue settlement
  path, and `mulchCarryStateForField` publishes the carry readout.
- **Rotation memory**: `crop-quality.ts#rotationPathogenPressure` and
  `ROTATION_PATHOGEN_HOST_GROUPS` (`winter_wheat` → `sorghum_small_grain`)
  raise pathogen pressure after a wheat/small-grain predecessor; a favourable
  rotation earns the quality bonus. `field-history.ts#rotationAcceptance` keeps
  four seasons, penalises consecutive crops up to 0.15 with a 0.7 floor.
- **Stubble**: `harvest.ts`/`crop-completion-harvest.ts` read `stubble_crop`
  to scale residue (`STUBBLE_RESIDUE_FRACTION`) so cover/mulch and field
  history are fed from real harvest residue.
- **Overwinter exposure**: frost/heave kill is computed by
  `crop-kill-gates.ts#evaluateCropKillGates` using the shared
  `weather.ts#FROST_CROP_HARDINESS_C` and `frostHardinessForRunDay`
  (spring-scoped for orchard/vine/strawberry, not winter wheat); frost damage
  is published to the field observation (`frostDamagePct`, `frost` risk).

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Soil texture/water/pH drive growth factors | `engine/soil.ts#createSoil`, `#waterStress`, `#phQualityFactor`, `#nutrientSufficiency` | source-verified |
| Trafficability gates fieldwork | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason` | source-verified |
| pH/compaction/stones feed decision path | `agronomy.ts`, `observe-views.ts` compactionProjection | source-verified |
| `MULCH_BONUS_CROPS` includes `winter_wheat` | `timing-curves.ts` | source-verified |
| Rotation pressure + host group | `crop-quality.ts#rotationPathogenPressure`, `ROTATION_PATHOGEN_HOST_GROUPS`; `field-history.ts#rotationAcceptance` | source-verified |
| Stubble flag alters residue | `crop-completion-harvest.ts` (`STUBBLE_RESIDUE_FRACTION`) | source-verified |
| Winter frost exposure | `crop-kill-gates.ts#evaluateCropKillGates`, `weather.ts#FROST_CROP_HARDINESS_C` | source-verified |

## Findings

No new finding beyond WW-01/WW-03. Soil quality multipliers and rotation
pressure are live and reach the crop decision/observation path.

## Regression scenarios

- Positive: a low-pH field loses yield via `phQualityFactor`; after a wheat
  year, `rotationPathogenPressure` rises and the following winter wheat suffers
  quality pressure; a no-till wheat stubble field carries residue into the next
  crop.
- Negative: an untrafficable field refuses planting with a specific
  `soilTrafficabilityReason` rather than silently accepting it.

