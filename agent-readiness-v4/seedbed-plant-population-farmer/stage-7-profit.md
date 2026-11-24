# Stage 7 — Profit

Does a fixed-seed 365-day year reward good establishment?

## Intended behavior

The prompt asks whether emergence changes yield/profit rather than being cosmetic.

## What works now (source-verified)

- Establishment factors reach `yieldPotentialPerAcre` (`src/farmbench/engine/crop-completion.ts:581-607`), so they are economically causal in principle.
- Published profitability flags are now verified **bidirectionally** against recomputed profit (`scripts/check-reference-year.ts:13,40-55`): `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` sets only the flag threshold, and a disagreeing flag fails closed in either direction. `lat.md/validity-evidence.md` records the same.

## What is broken or missing now

- **SB-09 PARTIAL (not FIXED):** the reference is 2/3 profitable — seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢**, seed 3 **+1,469,650¢** (`docs/reference/scripted-year-baseline.json`). An honestly flagged unprofitable seed 1 is allowed; there is no "all seeds profitable" rule, but there is no fixed-seed season that rewards establishment quality specifically, and no establishment-specific reward band. No fresh seed-1 A/B was re-probed.

## Exact fixes

1. Add a documented establishment-quality signal to scoring and a seed-1 regression comparing an even stand with a thin stand; do not invent constants. Report seed 1's unprofitability honestly meanwhile.

*v3 fixed-seed probes were not re-run in v4; current state is source/artifact-verified.*
