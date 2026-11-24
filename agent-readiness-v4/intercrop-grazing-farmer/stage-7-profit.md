# Stage 7 — Profit

Does a fixed-seed 365-day year reward the companion layer?

## Intended behavior

The prompt asks whether graze-and-terminate changes profit through feed and nitrogen.

## What works now (source-verified)

- Feed value, manure and N credits reach real state, so the companion layer is economically causal in principle (`src/farmbench/engine/intercropping.ts:257-334`).
- Published profitability flags are verified **bidirectionally** against recomputed profit (`scripts/check-reference-year.ts:13,40-55`); `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable.

## What is broken or missing now

- **IG-10 PARTIAL (not FIXED):** the reference is 2/3 profitable — seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢**, seed 3 **+1,469,650¢** (`docs/reference/scripted-year-baseline.json`). No verified grazed-cover practice payment; IG-3/IG-7 still distort the timing/cost story; no fresh companion-year A/B re-probed.

## Exact fixes

1. Add a verified practice payment or a seed-1 companion regression once calibration/payment exists; do not hard-code a companion premium. Report seed 1's unprofitability honestly.

*v3 fixed-seed probes were not re-run in v4; current state is source/artifact-verified.*
