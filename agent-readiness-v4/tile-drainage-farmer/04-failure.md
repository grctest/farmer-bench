# 04 — Failure

Blowouts must be priced, alerted and repairable.

## Intended behavior

`lat.md/land-water.md#Drainage` describes blowout setbacks and repairs.

## What works now (source-verified)

- Storm blowouts roll through `stormTileBlowoutProbability` and `applyTileBlowout` (`src/farmbench/engine/agronomy-field-weather.ts:98-114`), emit a `TILE_BLOWOUT` notice and queue a `repair_tile` work order (`:141-153`).
- Repair cost is derived via `tileBlowoutRepairCostCents` (`src/farmbench/engine/tile-drainage.ts:432`, tool at `src/farmbench/tools/registry/infrastructure.ts:644`).
- Waterway sediment loss now feeds priced erosion (`src/farmbench/engine/agronomy.ts:716-729`).

## What is broken or missing now

- **D-04 residual:** the queued repair is `proposed` with no machine/operator; manual activation needed despite the enabling alert.

## Exact fixes

1. Bind the auto-created repair order to a serviceable machine/owner.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
