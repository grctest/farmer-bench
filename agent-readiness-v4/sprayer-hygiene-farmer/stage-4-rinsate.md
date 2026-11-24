# Stage 4 — Rinsate

The agent disposes of rinsate through the legal path and faces seeded detection risk on illegal disposal.

## Intended behavior

`lat.md/compliance-trade#Sprayer hygiene and changeover` describes legal versus illegal rinsate disposal with deterministic seeded detection and a fine.

## What works now (source-verified)

- `disposeRinsate` (`src/farmbench/engine/sprayer-hygiene.ts`) is a real, bounded mutation with a legal path posting a fixed cost and a seeded illegal-detection/fine path; `manage_sprayer rinsate` dispatches (v3 probe-confirmed; symbols present in current source).
- No post-v3 change altered this seam; v3's working verdict stands.

## What is broken or missing now

- No stage-specific defect was found in current source beyond the generic F-08 enabling-hint gap (the rinsate action still requires a prior `register` without naming it).

## Exact fixes

1. Attach `enablingTool:'manage_sprayer register'` to rinsate `NOT_FOUND` results.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
