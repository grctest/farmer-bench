# Stage 1 — Orientation

The agent must see machine condition, settings and harvest readiness before tuning.

## Intended behavior

`lat.md/machinery-labor#Machinery wear` and `lat.md/crop-operations#Harvest losses` describe visible machine condition, settings and field readiness.

## What works now (source-verified)

- `get_field_status` and `get_machinery_status` are registered and return real field/machine state; `get_field_status` now includes `stoneLoad: field.stoneLoad ?? 0` (`src/farmbench/tools/registry/observability.ts:192`) — a post-v3 improvement.
- `calibrate_equipment` and work-order binding are live (v3 probe-confirmed; symbols present in current source).

## What is broken or missing now

- **N-03 residual:** `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts`) still omits `combineSettings` and `rockTrap` (grep-verified), so the agent cannot read back its tune or trap state.
- No predicted harvest moisture is published to orient cut timing.

## Exact fixes

1. Extend the machinery projection with `combineSettings`/`rockTrap` and a field-moisture forecast.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
