# Stage 5 — Yield and profit

A fixed-seed 365-day year must make texture-driven water physics consequential.

**Design intent:** `lat.md/design-decisions.md#Comparability contracts` requires a texture-only counterfactual distinct from grading; `lat.md/enterprise-economics.md` covers irrigation cost and returns.

**What exists (committed-artifact):** `docs/reference/scripted-year-baseline.json` publishes `soil-texture-water-physics-farmer` (seed 3, metric nav, `deltaCents` 142479, `pass: true`), resolving the old "no profitability proof" finding at artifact level.

**What is broken (source-verified + committed-artifact, Medium):** the spec is `soilLens('soil-texture-water-physics-farmer', 'soil.waterMm + N', FERTILE, DEPLETED, ['loam','compacted-clay'])` (`lifecycle-drivers-environmental.ts:723-729`): a generic fertile/depleted soil change with texture only in the arm labels, hashes identical to six other lenses; all reference seeds unprofitable. Texture's actual settlement effect is the class ceiling via `soilGradingQualityFactor` (`soil-grading.ts:437`, called at `crop-completion.ts:1742`), not hydraulic physics (F-4).

**Fix:** publish a sand-vs-clay driver holding soil class constant after F-1 lands, so water physics can be priced separately from grading; use a profitable seed.

**Verdict:** artifact proof is generic; physics consequence unproven.
