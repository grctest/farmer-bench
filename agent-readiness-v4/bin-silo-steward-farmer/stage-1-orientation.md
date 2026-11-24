# Stage 1 — Orientation

The agent must see bin/silo inventory, prep state, fill levels and holding clocks.

## Intended behavior

`lat.md/crop-operations#Hauling and storage` describes visible bin prep, fill and holding clocks before grain is lost.

## What works now (source-verified)

- `get_inventory` exposes lot fill/moisture; **BS-03 FIXED:** a typed `StorageObservation` (`src/farmbench/engine/observe.ts:285,800`) is built by `grainStorageView` (`src/farmbench/engine/observe-views.ts:255-294`) with per-structure capacity/used/free/condition/`binBaited` and per-lot moisture/grade.
- `get_infrastructure_status` exposes failed assets (`src/farmbench/tools/registry/infrastructure.ts`).

## What is broken or missing now

- No stage-1 defect remains from BS-03; prep/fill/holding are now observable through `get_observation` (no dedicated `get_storage_status` tool was found, but the typed view covers the need).

## Exact fixes

1. None required for orientation (BS-03 fixed); optional `get_storage_status` convenience tool.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
