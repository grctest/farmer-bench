# Stage 5 - Settlement and profit

Question: does a fixed-seed 365-day year reward spatial diversification, or is correlation cosmetic?

## Design intent

The benchmark scores one 365-day year to a NAV. If correlated rain matters economically, a diversified footprint should produce a more stable (and, on a bad-storm seed, better) outcome than a concentrated one.

## What works

- Per-field rain reaches soil water (`updateSoilWithFlux`), crop stress (ET deficit via `WATER_STRESS_KY`) and harvest settlement, so a field that gets more rain really does yield differently. Correlation changes realized outcomes.
- The grid tick and field settlement both consume the same distance-decayed correlation, so the effect is not cosmetic at the field level.
- Fixed-seed runs are deterministic, so an agent can replay a footprint and compare.

## What is broken or missing for an AI agent

- Settlement does not reward diversification per se. Scoring is a single deterministic NAV; correlation changes the variance of outcomes but not their expectation, and nothing in `scoreFarmRun` or the observation surface prices correlated risk. On a given seed a concentrated footprint can easily out-earn a diversified one by luck, and an agent cannot distinguish skill from seed.
- There is no counterfactual artifact that compares a diversified and a concentrated footprint for the same seed, so the claim "diversification is valuable" is unproven in-run.
- `get_spatial_exposure` reports correlation but not expected profit or variance, so the agent cannot connect the geometry to the score.

## How to fix

- Add a scripted/lifecycle counterfactual that runs the same seed with a diversified and a concentrated field layout and reports both NAVs and the variance of per-field yield loss.
- If diversification is a designed edge, add a risk-adjusted scoring term (or at least a published risk metric) so the reward is legible.
- Extend `get_spatial_exposure` with an expected-yield-variance proxy per footprint so the agent can act on the number it sees.
