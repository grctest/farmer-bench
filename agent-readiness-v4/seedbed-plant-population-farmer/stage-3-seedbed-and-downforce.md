# Stage 3 — Seedbed and downforce

Tillage finish, planter depth and downforce should price a repeatable establishment factor.

## Intended behavior

`lat.md/crop-operations.md#Interventions` describes seedbed/downforce establishment.

## What works now (source-verified)

- `plantingSeedbedFactor` (`src/farmbench/engine/crop-interventions.ts:46`) is applied in settlement (`src/farmbench/engine/crop-completion.ts:591-596`), and `downForceEstablishmentFactor` is folded in from `:71`.
- Population/depth/downforce/traffic-lane arguments are captured into the work-order effect (`src/farmbench/tools/registry-work-order-planting.ts:664-729`).

## What is broken or missing now

- **SB-06:** `downForceEstablishmentFactor` is still clamped `[0.85,1]` (`crop-interventions.ts:86-96`); the 40-150 psi band is undocumented in tools.
- **SB-04:** the applied factor is not readable after settlement.

## Exact fixes

1. Replace provisional magnitudes with sourced bands; publish per-crop guidance; expose the applied factor.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
