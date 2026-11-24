# Stage 6 — Stand value

A thin or poorly emerged stand should be valued below an even one.

## Intended behavior

`lat.md/crop-operations.md#Harvest losses and field history` describes stand valuation.

## What works now (source-verified)

- `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts`) values stands from their potential; settlement writes `yieldPotentialPerAcre` (`crop-completion.ts:581-607`), so a thin stand carries lower value.
- Harvest records `compactionAtHarvest`/`limeStatusAtHarvest` (`crop-completion.ts:1193-1198`).

## What is broken or missing now

- **SB-04:** no tool exposes the growing-crop line's establishment inputs, so the agent cannot attribute a value difference to depth/population/downforce.

## Exact fixes

1. Surface an `establishment` block in `get_field_status` and the zone NAV breakdown, sourced from the settled stand.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
