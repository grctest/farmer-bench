# Stage 6 - Profit

Question: does a fixed-seed 365-day year reward drainage and fast flood response?

## Design intent

A flood-resilient operation should out-earn a passive one on the same seed through avoided drowning losses and preserved stands.

## What works

- Waterlogging lowers yield through `drainedWaterloggingFactor` and ET-deficit stress, and tile drainage lowers soil water, so drainage has a real yield channel.
- Playbook actions post real costs and reduce unmitigated loss per day, so fast response has a cash effect.
- Fixed-seed runs replay deterministically, so two strategies can be compared.

## What is broken or missing for an AI agent

- The calibrated major-flood band is not wired to settlement. `majorFloodTrafficabilityDays` (`src/farmbench/engine/calibrated-weather.ts:473`) is consumed only by `majorFloodDurationTicks` (`calibrated-weather.ts:477`), which sets event duration in `armCatalogEvent`. The zero-trafficability days never block field work and never enter yield or profit. [Enhancement pass: INVALIDATED - the duration sets the flood event window, `floodActive` forces `trafficable = false` and feeds the drown kill in `src/farmbench/engine/agronomy.ts:1391-1416,1858-1860`, and the scheduler refuses untrafficable fields (`src/farmbench/engine/scheduler/index.ts:893-901`).]
- Because the replant settlement path is dead (stage 5), a drowned stand's recovery economics are only partly realized.
- No counterfactual artifact compares "install tile + respond fast" against "do nothing" on the same seed, so the profit claim is unproven in-run.

## How to fix

- Apply `majorFloodTrafficabilityDays` to field trafficability during a major flood so the calibrated band reaches yield.
- Route replant through the live completion path.
- Add a lifecycle counterfactual that prints both NAVs for the same seed.
