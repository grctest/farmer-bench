# Stage 5 — Efficacy

Control efficacy must decay/expire and stage-weighted damage must apply with or without controls.

## Intended behavior

`lat.md/crops.md#Yield and harvest` describes damage factors feeding quality.

## What works now (source-verified)

- `controlEfficacy` decays with habituation and expires past `persistenceDays` (`src/farmbench/engine/wildlife.ts:222-242`).
- **WF-05 FIXED:** `wildlifeFieldFactor` derives damage from seeded pressure whenever a seam exists (`:296-302`), reaching quality via `src/farmbench/engine/agronomy.ts:875`. Post-commit refinement: damage now applies only above an economic `pressureFloor` per species (`:313-329`).
- **WF-02 FIXED:** expired controls can be replaced (`:427-430`).

## What is broken or missing now

- No expiry-top-up alert beyond the generic pressure alert (`:562-567`).

## Exact fixes

1. Surface a `control_expiring` alert naming `install_wildlife_control` before the window lapses.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
