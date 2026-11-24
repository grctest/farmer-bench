# Stage 2 — Scouting

Scouting must produce bounded noisy sightings and create the seam that enables damage.

## Intended behavior

`lat.md/precision-agronomy.md#Vertebrate pests` describes scouting as seam-creating.

## What works now (source-verified)

- `recordWildlifeObservation` appends a bounded, invariant-checked record and prunes stale ones before the 12-record cap (`src/farmbench/engine/wildlife.ts:493-528,509-515`). **WF-04 FIXED.**
- Observations are noise-shaped with a positive clamp (`:207-218`). **WF-03 FIXED.**

## What is broken or missing now

- No structural break found in this stage; v3 observation-cap dead end is repaired.

## Exact fixes

1. None; keep the cap-recycling regression.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
