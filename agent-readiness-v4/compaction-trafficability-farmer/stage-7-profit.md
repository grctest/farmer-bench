# Stage 7 — Profit

Does a fixed-seed 365-day year reward patience and punish wet-field traffic?

## Intended behavior

The prompt asks whether structure protection is economical.

## What works now (source-verified)

- Wet-field traffic now has a priced wear/fuel penalty (`src/farmbench/engine/machinery.ts:60-62,87,109`).
- Published profitability flags are verified **bidirectionally** against recomputed profit (`scripts/check-reference-year.ts:13,40-55`); `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable.

## What is broken or missing now

- **CT-08 PARTIAL (not FIXED):** the reference is 2/3 profitable — seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢**, seed 3 **+1,469,650¢** (`docs/reference/scripted-year-baseline.json`). No structure-specific patience reward, seed-1 wetness remains freeze-driven (CT-05), and no fresh structure counterfactual was re-probed.

## Exact fixes

1. Add a scored workable-days/structure signal and a wet-regime seed counterfactual once calibration data exists; do not hard-code a patience reward. Report seed 1's unprofitability honestly.

*v3 fixed-seed probes were not re-run in v4; current state is source/artifact-verified.*
