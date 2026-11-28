# Stage 5 — Settlement and profit

A fixed-seed 365-day year must reward spatial diversification, not treat correlation as cosmetic.

**Design intent:** `lat.md/design-decisions.md#Comparability contracts` requires a published counterfactual; `README.md` comparability notes constrain cross-run comparisons.

**What exists (committed-artifact):** `docs/reference/scripted-year-baseline.json` publishes `spatial-convective-rain-farmer` (seed 3, metric nav, `deltaCents` 142479, `pass: true`), resolving the old "no diversification counterfactual" finding at artifact level.

**What is broken (source-verified + committed-artifact, Medium):** the spec is `soilLens('spatial-convective-rain-farmer', 'soil.waterMm + N', FERTILE, DEPLETED, ['even-rain','convective-patch'])` (`lifecycle-drivers-environmental.ts:1007-1013`): a generic soil-state change, not a footprint/correlation comparison. Hashes and delta match six other lenses; all reference seeds are unprofitable; field positions are hash-derived and no foot-print tool exists (F-4).

**Fix:** publish a concentrated-vs-dispersed driver on fixed seed that holds soil constant and reports pairwise correlation plus NAV; use a profitable seed.

**Verdict:** artifact proof exists but is not spatial; profit consequence unproven.
