# Stage 7 — Profit

Does a fixed-seed 365-day year reward exclusion and punish unprotected fields?

## Intended behavior

The prompt asks whether wildlife exclusion is economical.

## What works now (source-verified)

- Unprotected fields take seeded damage above an economic pressure threshold (`src/farmbench/engine/wildlife.ts:313-329`), so exclusion has a real counterfactual; the install tool publishes `economicThreshold`, `economicPayback` and `netBenefitCentsPerAcre` (`src/farmbench/tools/registry/wildlife.ts:181-183`).
- Published profitability flags are verified **bidirectionally** (`scripts/check-reference-year.ts:13,40-55`); `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable.

## What is broken or missing now

- **WF-08 PARTIAL (not FIXED):** the reference is 2/3 profitable — seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢**, seed 3 **+1,469,650¢** (`docs/reference/scripted-year-baseline.json`). Damage magnitude is still small relative to control cost; no defended-vs-undefended NAV counterfactual was re-probed.

## Exact fixes

1. Tune damage/cost constants from external data and add a seed-1 counterfactual regression; do not hard-code a wildlife premium. Report seed 1's unprofitability honestly.

*v3 fixed-seed probes were not re-run in v4; current state is source/artifact-verified.*
