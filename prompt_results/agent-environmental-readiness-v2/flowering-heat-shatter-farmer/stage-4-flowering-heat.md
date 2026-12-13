# Stage 4 - Flowering heat

Does a hot day during flowering actually cut grain set via a stage-specific factor, and is
it fatal only at extreme heat?

**Status: the graded factor works; the kill gate is too eager (H-1) and the alert is
misaligned (H-2).**

## Source trace

- Rules: `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` publishes per crop
  `thresholdC`, min/max loss %/day, `minimumHotDays` and the sensitive stage: corn 32 C,
  5-10%/day, 1 day, VT_R1; soybean 32 C, 3%/day, 4 days, R1_R2; small grain 32 C,
  4%/day, 1 day, anthesis; sorghum 38 C, 2-4%/day; canola 30 C; pumpkin 32 C, 2 days.
- Graded loss: `#floweringHeatYieldFactor(crop, stage, tMaxC, hotDays)` returns 1
  outside the stage or below threshold, and otherwise
  `max(0, 1 - midpointLoss/100 * hotDays)`.
- Kill: `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` sets
  `killCause = 'heat'` when the stand is flowering, `tMaxC > threshold` and
  `floweringHotDays >= minimumHotDays` - the **same** threshold and count as the loss
  curve. Corn and small grain therefore die on the first day above 32 C.
- Dome: an active heat dome multiplies the factor by `(1 - domeLossPerDay)` after the
  crop's own hot-day minimum.
- The heat factor is folded into `thermalQuality` in agronomy
  (`floweringHeatFactor` multiplied into the daily quality channel).

## What works

- The loss is stage-specific and crop-specific; sorghum at 36 C is correctly neutral,
  soybean needs 4 days, corn loses 7.5%/day midpoint.
- The dome band is additive only after the crop's own minimum.

## Defect (H-1)

A single 32.1 C day kills corn at flowering (`killCause = 'heat'`, stand set to
`failed`, `cumulativeQuality` capped at 0.02) before the graded 7.5% loss can matter.
The docs describe 32 C as the *loss* threshold and reserve fatality for extreme heat.
The same applies to small grain (1 day) and eventually soybean (4 days).

## Defect (H-2)

The flowering-heat alert in `src/farmbench/engine/observe-alerts.ts` requires
`floweringHotDays >= 2`. Corn is dead after day 1, so the alert cannot warn it in time;
the message also suggests irrigation.

## Verdict

The physiology is live; the lethality and alert thresholds need separation from the loss
threshold.
