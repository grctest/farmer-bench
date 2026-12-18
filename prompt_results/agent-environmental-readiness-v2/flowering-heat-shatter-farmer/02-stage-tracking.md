# Stage 2 - Stage tracking

## What works (source-verified)

- `src/farmbench/engine/phenology.ts#stageForGdd(gdd, target)` maps accumulated
  GDD to planted/emergence/vegetative/flowering/grain_fill/mature through
  `STAGE_GDD_FRACTIONS` (0.15/0.5/0.7/0.95), and `#stageForStandGdd` adds
  vernalization gating and the repeat-cut flower hold (lines 534-548, 650-675).
- The agronomy tick advances stage from real thermal time
  (`advanceCropStandTick`, lines 761-774), so heat is evaluated against the
  stage the stand is actually in, not the calendar.
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` reads the
  stand stage, counts hot days only while `stage === 'flowering'`, and applies
  the graded and kill bands (lines 148-260). The zoned path shares the same
  verdict (`crop-zones.ts#advanceZoneTick`, lines 686-774).
- The crop-to-rule-stage mapping (`crop-zones.ts#floweringHeatGroup`, lines
  1744-1780) closes the previous stage-mismatch finding: the rule stage is
  supplied by the mapping, not by the coarse stand label.

## Gaps for an agent

- The stand stage is one label spanning GDD fraction 0.5-0.7; the actual
  anthesis sub-window is not persisted, so every hot day in the whole stage
  counts the same (Low, L1).
- The hot-day counter increments only on the Night tick
  (`crop-kill-gates.ts` line 164), so on the first hot day only one of four
  ticks carries the loss; the counter is a whole-day count but the penalty is
  not (folded into High, H4).
- A heat-killed stand publishes `stage: failed` with no death cause in the
  observation or status read, and the heat alert has no stage guard
  (Medium, M4).

## Verdict

**Functional**: anthesis-sensitive stages are identified well enough for the
heat rule to fire at the right stage. Resolution (no anthesis sub-window) and
post-kill attribution remain gaps. No runtime probe was run.
