# Stage 2 - Stage tracking

## What works (source-verified)

- `src/farmbench/engine/phenology.ts#stageForGdd(gdd, target)` maps accumulated GDD to
  planted/emergence/vegetative/flowering/grain_fill/mature via
  `STAGE_GDD_FRACTIONS`, and `#stageForStandGdd` adds vernalization gating.
- The agronomy tick advances stage from real thermal time, so a heat event is
  evaluated against the stage the stand is actually in, not the calendar:
  `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` reads
  `input.stage` and `floweringHeatGroup(cropId)` maps a crop onto its heat rule
  group.

## Gaps for an agent

- The stand stage is a single label; the exact anthesis window (a few days
  inside `flowering`) is not persisted, so a hot day at the start of flowering
  and one after pollination are treated the same (Low).
- The hot-day counter increments only on Night ticks
  (`crop-kill-gates.ts` line ~164), so it counts whole hot days - correct - but
  the agent sees the counter only after the fact (Low).

## Verdict

**Functional**: anthesis-sensitive stages are identified well enough for the
heat rule to fire at the right stage.
