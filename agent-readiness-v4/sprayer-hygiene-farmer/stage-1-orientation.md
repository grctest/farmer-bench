# Stage 1 — Orientation

The agent must see registered sprayers, current loads and residue before it can plan a clean changeover.

## Intended behavior

`lat.md/compliance-trade#Sprayer hygiene and changeover` and `lat.md/tool-domains` describe visible sprayer inventory, load/residue state and residue/cleanout alerts in `buildObservation`.

## What works now (source-verified)

- `manage_sprayer status`, `spray_field`, `get_observation`, `get_field_status` and `get_weather_forecast` are registered on the public dispatcher (v3 probe-confirmed; symbols present in current source).
- `sprayerHygieneAlerts` publishes residue-risk and expired-stock alerts into `buildObservation`; residue is now written at completion (`src/farmbench/engine/crop-operations.ts:899`), so the alert has real state to read.

## What is broken or missing now

- **F-03:** the status projection (`src/farmbench/tools/registry/sprayer-hygiene.ts:202`) consumes `storageEfficacyFactor` for display only; the notice seam has no reader in the label/settlement path.
- **F-08:** a fresh run with no registered sprayer returns `NOT_FOUND` without an `enablingTool:'manage_sprayer register'` hint.

## Exact fixes

1. Add a `get_sprayer_status` read that exposes residue/load/prep with an enabling hint when no machine is registered.
2. Give `NOT_FOUND` results the `manage_sprayer register` enabling tool.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
