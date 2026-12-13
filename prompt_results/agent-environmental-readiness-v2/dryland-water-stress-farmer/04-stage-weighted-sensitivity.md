# Stage 4 - Stage-weighted sensitivity

Is the deficit converted to yield loss through a stage-weighted Ky factor rather than one
flat drought penalty?

**Status: works.**

## Source trace

- Table: `src/farmbench/engine/yield.ts#WATER_STRESS_KY` publishes per-crop bands, e.g.
  corn `overall 1.3, V6_V12 0.4, VT_R1 1.5, R2_R5 0.8`; soybean `R1_R2 0.5,
  R3_R5 1.1`; small grain `boot_anthesis 1.3`; potato
  `tuber_initiation_bulking 1.25`.
- Mapping: `#waterStressCropIdFor` maps catalog ids to the Ky group (corn/corn_early ->
  corn, barley/oats/rye/spring wheat/winter wheat -> small_grain, and so on), and
  `#waterStressStageFor` maps the machine stage to the sensitive band (corn
  flowering -> VT_R1, grain_fill -> R2_R5, and so on).
- Application: `#etDeficitYieldFactor` uses `#kyForCropStage`, which falls back to the
  crop's `overall` band when no stage applies.
- Readout: `agronomy.ts#waterStressKyDiagnostics` returns `{ ky, kyStageFallback }`,
  surfaced in `observe-alerts.ts` and `observe-views.ts`. The legacy
  `yield.ts#waterStressFactor` is explicitly advisory with no settlement caller
  (`ADVISORY_LOSS_FACTOR_LABELS`).

## What works

- Ky genuinely varies by stage: the same ET ratio costs more at corn flowering (1.5)
  than vegetative (0.4), which is the physiological point of the lens.
- The readout reports the stage fallback, so an agent knows when the generic band was
  used.
- Unmapped crops fall back to the legacy water-quality channel rather than crashing.

## Gaps

- The effective applied factor is `min(legacyChannel, KyFactor)`. The published `ky` and
  `etDeficitFactor` can therefore differ from the limiting channel, and the alert does
  not say which one bound (low; see D-4 for the alert wording).
- The Ky table has no entry for several catalog crops (e.g. cover mix, pumpkin); those
  stands get no stage weighting at all. That is an honest fallback, but a crop without a
  table cannot experience the stage-weighted edge.

## Verdict

Exposed, reachable and functional for the crops in the table.
