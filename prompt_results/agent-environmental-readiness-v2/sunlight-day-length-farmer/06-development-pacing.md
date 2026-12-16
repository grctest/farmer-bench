# Stage 6 - Development pacing

## What works (source-verified)

- Stage transitions are engine state, not labels: `stageForGdd` /
  `stageForStandGdd` feed the agronomy advance, and the stage drives kill gates
  (`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` uses stage
  windows), pest susceptibility (`profileForCropState`), harvest readiness,
  flower cut windows and the daily quality channels.
- `src/farmbench/engine/phenology.ts#dailyQualityProduct` folds each day's
  stress into cumulative quality, so a longer time in a stressy stage costs
  more.
- `predictedFloweringDayFor` and `projectedAnthesisDayPercentiles` give the
  agent an advisory window for pollination/heat-risk planning.

## Gaps for an agent

- The flowering projection uses `CALIBRATED_DAILY_GDD`, not the weather-updated
  forecast: `lat.md/crops.md#Crop development` documents it as advisory. An
  agent that plans heat-sensitive stages on it can be off by many days.
  Fix: recompute the projection from the bounded 7-day forecast plus normal
  GDD, and label the basis.
- No tool shows which stage-gated hazards (frost, heat, pest window) are
  imminent from the current GDD rate (Low).

## Verdict

**Functional**: stages really drive quality, pests and harvest timing.
