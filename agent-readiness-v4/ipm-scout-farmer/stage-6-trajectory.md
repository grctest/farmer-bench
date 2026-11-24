# Stage 6 — Trajectory

Multi-season resistance should compound from repeated chemistry and be observable.

## Intended behavior

`lat.md/precision-agronomy#Pest pressure` describes resistance trajectories from same-mode repetition.

## What works now (source-verified)

- **IPM-1 partial:** `fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`) now tracks per-mode streaks from completed spray orders and feeds crop quality at `:872`; `resistanceFactorAfterSpray` is the shared engine (`src/farmbench/engine/application-constraints.ts:1307`).

## What is broken or missing now

- **IPM-5:** `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:571`) is caller-free; no year-rollover projection or observable trajectory.
- **IPM-1 residual:** the booking gate remains count-based (`field-work.ts:82,141-142`).

## Exact fixes

1. Wire `projectResistanceTrajectory` at year rollover and surface a resistance read; feed the gate from per-mode state.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
