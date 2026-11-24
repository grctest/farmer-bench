# 07 — Profit

Does a fixed-seed 365-day year reward drainage?

## Intended behavior

The prompt asks whether drainage pays through workable days and yield.

## What works now (source-verified)

- Controlled drainage and trafficability relief are causal (D-01, field payoff).
- Published profitability flags are verified **bidirectionally** against recomputed profit (`scripts/check-reference-year.ts:13,40-55`); `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable.

## What is broken or missing now

- **D-07 PARTIAL (not FIXED):** the reference is 2/3 profitable — seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢**, seed 3 **+1,469,650¢** (`docs/reference/scripted-year-baseline.json`). No scored workable-days signal; no fresh tiled-vs-control NAV comparison re-probed.

## Exact fixes

1. Add a drainage/workable-days signal to scoring and a wet-regime regression once calibration data exists; do not hard-code a drainage premium. Report seed 1's unprofitability honestly.

*v3 fixed-seed probes were not re-run in v4; current state is source/artifact-verified.*
