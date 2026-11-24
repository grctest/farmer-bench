# Stage 7 — Profit

Does a fixed-seed 365-day year reward corrected pH?

## Intended behavior

The prompt asks whether acidic neglect is punished through sufficiency.

## What works now (source-verified)

- Suppression of the v3 "strictly loss-making at every seed" claim: published profitability flags are verified **bidirectionally** against recomputed profit (`scripts/check-reference-year.ts:13,40-55`), with `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` as the flag threshold only; `lat.md/validity-evidence.md` records the same.

## What is broken or missing now

- **LIME-5 PARTIAL (not FIXED):** the reference is 2/3 profitable — seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢**, seed 3 **+1,469,650¢** (`docs/reference/scripted-year-baseline.json`). With LIME-3 (VRA lime no-op) and LIME-8 (staleness horizon) open, liming has no settled pH-specific mechanism to earn a return; no fresh acidic A/B was re-probed.

## Exact fixes

1. Resolve LIME-1/3 first, then require a positive NAV delta for a limed acidic arm versus neglect in a seed-1 regression; do not hard-code a pH premium. Report seed 1's unprofitability honestly meanwhile.

*v3 fixed-seed probes were not re-run in v4; current state is source/artifact-verified.*
