# Stage 4 - Stage-weighted sensitivity

## What works (source-verified)

- `src/farmbench/engine/yield.ts#WATER_STRESS_KY` is a per-crop table of stage entries; `#waterStressStageFor(cropId, stage)` maps a stand stage onto a calibrated entry, `#kyForCropStage` falls back to the crop's overall value, and `#etDeficitYieldFactor` applies
  `max(0, 1 - Ky * (1 - ETa/ETm))`.
- Stage weighting is real: the same ET ratio costs more at flowering than at emergence, matching `lat.md/crops.md#Yield and harvest`.
- `waterStressKyDiagnostics` publishes the resolved Ky and the fallback flag, so the agent can see when a stage-specific value was unavailable.
- `WATER_STRESS_KY` also names sorghum Ky 0.65 and the oat/soy entries (lat.md/crops.md).

## Gaps for an agent

- The agent sees Ky but not the crop's critical-stage calendar (the days when Ky peaks), so it cannot plan planting dates to move flowering out of the dry window without the crop guide's prose (Low).
- `waterStressFactor` (legacy) still exists and is labelled advisory; an agent could mistake it for the live path, though the docs and `waterStressKyDiagnostics` warn.

## Verdict

**Functional and calibrated**: one flat drought penalty is not what is applied.
