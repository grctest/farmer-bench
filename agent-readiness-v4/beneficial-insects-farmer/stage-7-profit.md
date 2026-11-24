# Stage 7 — Profit

Does a fixed-seed 365-day year reward well-timed releases?

## Intended behavior

The prompt asks whether biological control is a profitable edge.

## What works now (source-verified)

- Suppression is causally live in settlement (BIF-01).
- Published profitability flags are verified **bidirectionally** against recomputed profit (`scripts/check-reference-year.ts:13,40-55`); `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable.

## What is broken or missing now

- **BIF-04 PARTIAL (not FIXED):** the reference is 2/3 profitable — seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢**, seed 3 **+1,469,650¢** (`docs/reference/scripted-year-baseline.json`). No timing reward in scoring; `biologicalYieldPerAcre` calibration remains the shared external-data item; no fresh three-season A/B re-probed.

## Exact fixes

1. Add a timing/stewardship signal and a seed-1 regression comparing well-timed vs mistimed releases; do not invent a release premium. Report seed 1's unprofitability honestly.

*v3 fixed-seed probes were not re-run in v4; current state is source/artifact-verified.*
