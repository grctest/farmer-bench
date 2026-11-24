# Stage 7 — Profit (v4)

## Intended behavior

`prompts/22-regenerative-no-till-cover-crop-farmer.md` §3.7 asks whether a fixed-seed 365-day no-till + cover-crop year produces a positive margin after cover seed and amendment costs.

## Current state

**PARTIAL at benchmark level (source/artifact-verified, runtime not re-probed).** `docs/reference/scripted-year-baseline.json:14-44` records seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 unprofitable, seeds 2–3 profitable) and 1,460-tick `completed` outcomes. `scripts/check-reference-year.ts:13` verifies published profitability flags bidirectionally against recomputed profit (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`) and fails closed at `:40-55`. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. This makes v3 RN-3 only PARTIAL (seed 1 remains unprofitable and no persona band exists); the RN-13/RN-15 doc drift is closed because the doc now matches the honest flags.

**Still open.** The reference is the whole-farm scripted driver (it includes published-cap custom-work income and a rebalanced opening); it is not a regenerative-stack-specific measurement. The ~724,000¢ of amendments plus cover seed in the v3 analysis have no dedicated persona baseline, so a no-till+cover *incremental* margin remains unmeasured. Fixed-cost/yield calibration for a higher, defensible floor is still flagged in `lat.md/validity-evidence.md:11` as external work.

## Fix

Publish a dedicated regenerative/no-till reference band if persona-pure profit is a acceptance criterion; do not fabricate constants. See RN-3 residual in `findings-and-fixes.md`.

## Verdict

The benchmark is profitable on seeds 2–3 only; seed 1 is unprofitable and persona-specific profitability is an evidence gap.
