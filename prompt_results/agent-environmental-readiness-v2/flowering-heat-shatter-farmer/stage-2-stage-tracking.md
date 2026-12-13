# Stage 2 - Stage tracking

Do GDD-driven stages actually reach anthesis so a heat event can be tied to the sensitive
stage rather than to the calendar?

**Status: works.**

## Source trace

- `src/farmbench/engine/phenology.ts#stageForGdd` maps `gdd / target` through
  `STAGE_GDD_FRACTIONS` to planted, emergence, vegetative, flowering, grain fill,
  mature. `#stageForStandGdd` adds flower-cut and vernalization gating.
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` receives
  `stage` from the live stand and only evaluates the heat branch when
  `input.stage === 'flowering'`; the per-crop `FloweringHeatGroup.stage` (e.g. corn
  `VT_R1`) is applied inside `timing-curves.ts#floweringHeatYieldFactor`.
- `floweringHeatGroup` (`crop-kill-gates.ts`) resolves the catalog crop to the heat
  group, and `floweringHotDays` is persisted on the stand and reset when a day is not
  above the crop threshold.
- The agronomy pass (`src/farmbench/engine/agronomy.ts#createAgronomySystem`) feeds the
  stand stage and today's `tMaxC` into the gate each tick.

## What works

- Heat is applied only in the flowering stage, and the hot-day counter is tied to the
  stand's stage progression, not the calendar month.
- Zoned stands run the same verdict (`src/farmbench/engine/crop-zones.ts`).
- The stage ladder is single-authority; there is no parallel stage label.

## Gaps

- None in the stage identification itself. The downstream kill/alert thresholds are
  misaligned with the stage window (H-1, H-2).

## Verdict

Exposed, reachable and functional.
