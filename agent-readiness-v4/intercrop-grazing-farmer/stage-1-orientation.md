# Stage 1 — Orientation

Can the agent see the companion layer, forage and competition penalties?

## Intended behavior

`lat.md/crops.md#Intercropping and polyculture` describes companion state as observable.

## What works now (source-verified)

- `get_intercrop_status` stays registered read-only on all phases (`src/farmbench/tools/registry/intercropping.ts:89-115`) and now returns `forageKgHa` (`:144`).
- Observation carries `intercropCompanion` (`src/farmbench/engine/observe-views.ts:1170-1172`).

## What is broken or missing now

- **IG-4 residual:** no forage quantity, rest countdown, age-vs-30-day gate or N credit in field status/observation.

## Exact fixes

1. Add a shared companion projection with `grazeEligible`/`terminationEligible` to all three reads.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
