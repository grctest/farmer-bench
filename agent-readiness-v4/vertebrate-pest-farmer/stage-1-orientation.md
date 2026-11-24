# Stage 1 — Orientation

Can the agent see observed pressure without hidden draws?

## Intended behavior

`lat.md/precision-agronomy.md#Vertebrate pests` promises noisy, bounded sightings only.

## What works now (source-verified)

- `get_wildlife_status` is read-only across phases (`src/farmbench/tools/registry/wildlife.ts:22` region).
- **WF-03 FIXED:** noise is clamped to `[0.5,2]` (`src/farmbench/engine/wildlife.ts:207-209`; tool at `src/farmbench/tools/registry/wildlife.ts:42-45`).
- **WF-06 FIXED:** all-zero truth short-circuits to an all-zero observation (`wildlife.ts:198-200`).

## What is broken or missing now

- **WF-07:** no wildlife entry in the opportunity list; discovery is alert-driven only.

## Exact fixes

1. Add a `scout_wildlife` opportunity gated on a planted field with no wildlife seam.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
