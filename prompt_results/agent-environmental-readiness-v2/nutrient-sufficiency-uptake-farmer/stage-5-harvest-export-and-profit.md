# Stage 5 — Harvest export and profit

A fixed-seed 365-day year must make nutrient physiology consequential.

**Design intent:** `lat.md/crops.md#Yield and harvest` says harvest export is capped by the available pool; `lat.md/design-decisions.md#Comparability contracts` requires paired evidence.

**What works (source-verified):** harvest export debits pools via `applyNutrients` (`crop-completion.ts:1687`), capped by the available pool; sufficiency- and pH-driven quality reaches yield through the settlement chain.

**What exists (committed-artifact):** `docs/reference/scripted-year-baseline.json` publishes `nutrient-sufficiency-uptake-farmer` (seed 3, metric nav, `deltaCents` 142479, `pass: true`), resolving the old "no physiology proof" finding at artifact level.

**What is broken (source-verified + committed-artifact, Medium):** the spec is `soilLens('nutrient-sufficiency-uptake-farmer', 'soil.N/P/K', FERTILE, DEPLETED, ['sufficient','deficient'])` (`lifecycle-drivers-environmental.ts:737-743`): a starting-pool contrast, not a uptake-shape/sufficiency-timing driver; hashes and delta match six other lenses and all reference seeds are unprofitable (F-3).

**Verdict:** export is real; artifact proof is generic pool sensitivity, not physiology-timing proof.
