# 06 — Field payoff

Drainage must reopen fields sooner and raise yield.

## Intended behavior

`lat.md/crops.md#Soil`, `lat.md/crops.md#Yield and harvest` describe the payoff.

## What works now (source-verified)

- `tileReopensField` contributes to `field.trafficable` in the standard agronomy tick (`src/farmbench/engine/agronomy.ts:667-677`).
- `drainedWaterloggingFactor` receives live WFPS (`:934-939`), so drained fields score at least as well as undrained ones.

## What is broken or missing now

- No fresh workable-days/yield counterfactual was re-probed; D-05 dewatering helpers still dead.

## Exact fixes

1. Wire dewatering helpers and add a seed-1 tiled-vs-control workable-days regression.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
