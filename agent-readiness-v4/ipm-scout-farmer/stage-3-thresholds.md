# Stage 3 — Thresholds

Degree-day, economic and disease-infection pressures should drive treat/wait decisions.

## Intended behavior

`lat.md/precision-agronomy#Pest pressure`, `lat.md/weather` describe degree-day and leaf-wetness models feeding treatment decisions.

## What works now (source-verified)

- `pestTreatmentDecision` (`src/farmbench/engine/pests.ts`) returns a typed `treat`/`economicThreshold` decision persisted in scouting history; `scout_field` computes degree days/leaf wetness directly (v3 verified).

## What is broken or missing now

- **IPM-3:** the `advice` string can say "spray pays" while the stored decision says `treat:false`.
- **IPM-4:** the decision uses engine truth (`quality`), not the noisy observation, so fidelity upgrades do not change it.
- **IPM-5:** `pestDegreeDayPressure`, `diseaseInfectionPressure`, `economicThresholdPressure`, `pestLossBand` remain caller-free.

## Exact fixes

1. Derive `advice` from `treat`; compute from observed pressure + error band; wire or reclassify the rich helpers.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
