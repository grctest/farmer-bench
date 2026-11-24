# Stage 1 — Orientation

The agent must see seedbank, carryover and resistance state through `get_field_status` and observations.

## Intended behavior

`lat.md/crops#Soil (weed seedbank, herbicide carryover)` describes visible soil memory before the next pass locks in the treadmill.

## What works now (source-verified)

- **WF-04 FIXED (partial):** `src/farmbench/tools/registry/observability.ts:228-230` now exposes `weedSeedbank`, `herbicideCarryover` and `sprayApplications` on `get_field_status`.
- Per-mode resistance is computed in settlement (`src/farmbench/engine/agronomy.ts:215-241`).

## What is broken or missing now

- **WF-04 residual:** resistance is still absent from the status/observation view; free `scout_field` ignores `focus`, so only the paid visit returns a noisy seedbank. No seedbank/carryover alert in `buildObservation`.

## Exact fixes

1. Add resistance to the field view, honour `focus` in `scout_field`, emit a seedbank alert naming the enabling tool, and add `check_crop_rotation`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
