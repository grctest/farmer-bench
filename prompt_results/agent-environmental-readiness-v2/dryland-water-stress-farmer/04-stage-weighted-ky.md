# Stage 4 - Stage-weighted sensitivity

Re-audit against the current tree. Evidence **source-verified**; no runtime
probe or season run was executed.

## What works (source-verified)

- `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (~199-221) is a per-crop table
  of stage entries; `#waterStressStageFor` (~253-295) maps a stand stage onto a
  calibrated entry; `#kyForCropStage` (~298-309) falls back to the crop's
  `overall`; `#etDeficitYieldFactor` (~312-328) applies
  `max(0, 1 - Ky * (1 - ETa/ETm))`.
- Stage weighting is real in the table: corn flowering Ky 1.5 vs vegetative
  0.4; soybean grain fill 1.1 vs flowering 0.5; sorghum deliberately shallow at
  0.65.
- `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` (~205-216)
  publishes the resolved Ky and the fallback flag, and `get_field_status` and
  the field observation both surface it.
- The whole-field chain applies the table: `waterQuality` -> daily quality ->
  `cumulativeQuality` -> `biologicalYield` -> `harvestedYield`.

## Gaps for an agent

- **Not applied where the default crop settles.** Zone stands get
  `waterQuality: 1` because the agronomy zone pass supplies no quality
  (`src/farmbench/engine/crop-zones.ts#advanceZoneTick` ~800-820,
  `src/farmbench/engine/agronomy.ts` ~2123-2169). The canonical opening is
  zoned, and zoned harvest settles from zone stands
  (`src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`). The table is
  therefore bypassed for the default run (Critical, **C1**; the gap is already
  documented for the kill gate in
  `tests/unit/engine/enh-zone-kill-gates.test.ts` ~239-256).
- **The applied factor is not the Ky factor.** `etWaterQualityFactor` returns
  `min(1 - waterStress(soil), Ky branch)` (`agronomy.ts` ~182-197, ~1949), so in
  a dry spell the uncalibrated linear available-water index overrides the
  calibrated Ky curve - exactly when stage weighting should matter. The
  published `waterStressKy` and `etDeficitFactor` are different numbers
  (Medium, **M4**).
- **Kc artifact.** At high-Kc stages the ratio is capped below 1 even when wet
  (High, **H2**).
- **No critical-stage calendar.** The agent sees Ky but not the days when Ky
  peaks, and Kc is not published, so it cannot plan planting dates around the
  sensitive window (Medium, **M3**).
- **Unmapped crops.** Pumpkin resolves to Ky 0 with `kyStageFallback: true`
  (Medium, **M7**).
- **Stale test.** `tests/unit/engine/v3-water-irrigation-fixes.test.ts` ~329
  expects canola to be unmapped while the source maps it (Low, **L3**).

## Verdict

**Calibrated table, incomplete wiring.** Stage-weighted sensitivity exists and
is consumed, but only by whole-field stands; in the default zoned run the
calibrated curve is not what settles yield, and in dry spells it is capped by
a linear index even where it does.
