# Stage 6 — Yield and profit

Does a fixed-seed 365-day year reward keeping N out of loss pathways?

## What works

- N sufficiency and pH drive yield through `nutrientSufficiency` / `phQualityFactor` ([[crops#Soil]]), and N losses reduce the pool the crop can draw from.
- Denitrification and leaching are real pool reductions in settlement, so a wet year with a poor N program should yield less.
- `get_corn_mrtn_n_rate_band` and the sufficiency rows give the agent a rate reference (`src/farmbench/tools/registry/observability.ts:2612-2613`).

## What is broken or missing for an AI agent

- **The persona profit lens is a starting-pool proxy.** `wet-soil-nitrogen-loss-farmer` is a `soilLens` that patches nitrate 80/5 and ammonium 15 with arms `['retained', 'leached']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:796-802`). It sets initial pools rather than driving rainfall, drainage or application timing, so the NAV delta is a starting-nitrate difference, not a measure of keeping N out of loss pathways. (Medium, F-3.)
- Because wet-spring retention is not state-derived (F-1), the scored season cannot reward timing an application around a wet spring.
- The published reference year is unprofitable on seeds 1–3 (`README.md`).

## Verdict

The N-loss physics is live, but neither the application-timing edge nor the persona's profit attribution currently depends on it. The year rewards starting with more nitrate, not managing loss.
