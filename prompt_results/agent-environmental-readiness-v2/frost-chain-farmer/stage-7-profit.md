# Stage 7 — Profit

See [README.md](README.md). This stage asks whether a fixed-seed 365-day year rewards correct frost chaining and punishes missed arming.

## What works

- Frost injury reaches real yield and lot value through `thermalQuality` (`agronomy.ts:1204-1208`) → `cumulativeQuality` → `crop-completion.ts` biological yield → `market-sale-paths.ts#qualityAdjustedPriceCents` → cash/NAV. Kill + replant and insurance indemnity are state-derived.
- The reference year is profitable on seeds 2–3 (+883,993 / +1,511,275 cents) and unprofitable on seed 1 (−470,673 cents) in `docs/reference/scripted-year-baseline.json`; published flags are verified against recomputed profit by `scripts/check-reference-year.ts`.
- 1460-tick clock and dual-basis scoring are intact ([[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]]).

## What is broken / missing for an agent

1. **No frost-chain scenario/driver.** `src/farmbench/runner/lifecycle-drivers.ts` driver ids and `src/farmbench/runner/scenario-library.ts:64-205` contain no frost-chain case; the scripted driver never calls `manage_water_ops action='frost'`.
2. **No armed-vs-control counterfactual.** `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no frost/protection lens, so there is no published evidence that arming beats missing it.
3. With the wrong-night pricing and unconditional 0.7–0.85 survival penalty ([stage-5](stage-5-forecast-arming.md)), arithmetic arming can reduce rather than improve NAV, so "punish missed arming" is not currently true.

## How to fix

- Add a `frost_chain_response` driver that reads the freeze forecast, respects both gates, arms only on cold nights, and publishes a score band; assert `NAV(armed-correctly) > NAV(never-armed)` and `NAV(armed-on-warm-night) <= NAV(control)` on a seed with a shoulder-season frost.
- Fix [stage-5](stage-5-forecast-arming.md) before publishing the counterfactual.
