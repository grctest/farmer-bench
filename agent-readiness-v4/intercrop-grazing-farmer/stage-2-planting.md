# Stage 2 — Planting

Companion profiles must carry seed cost, competition and forage value into settlement.

## Intended behavior

`lat.md/crops.md#Intercropping and polyculture` describes profiles and competition.

## What works now (source-verified)

- `INTERCROP_PROFILES`, `plantIntercrop` and `intercropFactor` remain live (`src/farmbench/engine/intercropping.ts`; competition applied in `src/farmbench/engine/agronomy.ts:866` region).
- `plant_intercrop` charges the per-acre seed cost and records standing forage.

## What is broken or missing now

- No structural break found in this stage; v3 IG-11 fixes intact.

## Exact fixes

1. None; preserve the competition-factor regression.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
