# Stage 7 — Profit

Does a fixed-seed 365-day year make the calibrated rainfall regime consequential to the score?

## What works

- The regime reaches yield through realized soil water and ET stress, so it is not purely cosmetic.
- The reference year is reproducible and its profitability flags are checked against recomputed profit (`README.md`).

## What is broken or missing for an AI agent

- **The persona profit lens is not a rainfall lens.** `rainfall-regime-farmer` is registered as a `soilLens` over `soil.N/P/K + organic matter` with arms `['wet-regime', 'dry-regime']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:782-788`). It changes fertility, not precipitation, so the persona's NAV delta cannot be attributed to the rainfall regime. (Medium, F-3.)
- The published reference year is unprofitable on seeds 1–3 (`README.md`), so no persona, including this one, is currently shown to be profit-positive.

## Verdict

The generator and observations are live and calibrated, but the scored counterfactual does not isolate rainfall structure. Profit attribution for the rainfall-regime farmer is a generic soil-fertility proxy.
