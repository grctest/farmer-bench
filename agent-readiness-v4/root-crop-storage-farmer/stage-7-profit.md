# Stage 7 — Profit (v4)

## Intended behavior

`prompts/24-root-crop-storage-farmer.md` §3.7 asks whether a fixed-seed 365-day root-crop year pays back seed, spray, storage and spoilage.

## Current state

**PARTIAL at benchmark level (source/artifact-verified, runtime not re-probed).** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`), and `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. v3's ~$50k loss is now −478,835¢ on seed 1 (still unprofitable); seeds 2–3 are profitable.

**Still open.** The reference driver rotates `corn_early`/`soybean`, not roots; no root-specific 365-day baseline or calibrated root yield/price band is committed, so a root-crop year's profitability is still unmeasured rather than known-negative. Fixed-cost/yield calibration is external work.

## Fix

Add a root rotation to a reference driver and publish a root-specific three-seed baseline once external calibration is available; do not fabricate constants. See NEW-5 residual in `findings-and-fixes.md`.

## Verdict

The benchmark is profitable only on seeds 2–3; seed 1 is unprofitable and root-specific profit remains an evidence gap.
