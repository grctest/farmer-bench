# Stage 3 — Mode rotation

Same-mode resistance penalties and trip thresholds must punish treadmill chemistry.

## Intended behavior

`lat.md/precision-agronomy#Pest pressure`, `lat.md/compliance-trade#Application label checks` describe resistance factors and same-mode trip rules.

## What works now (source-verified)

- **WF-01 FIXED (residual):** `fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`) tracks per-mode streaks from completed sprays using `productMode` + `resistanceFactorAfterSpray`, and the peak feeds `fieldPestQuality` at `:872`. Mode rotation finally changes settled quality.

## What is broken or missing now

- **WF-01 residual:** `sprayThresholdBlock` still uses raw count (`src/farmbench/tools/registry/field-work.ts:82,141-142`, ~18 passes to refuse) and `projectResistanceTrajectory`/`scoutingVisibleResistance` remain caller-free.

## Exact fixes

1. Feed per-mode resistance into the gate; rebase to a 2–3-use streak; wire the trajectory/visibility helpers.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
