# Stage 6 — Profit

A fixed-seed 365-day year must make erosion and runoff costly.

**Design intent:** `lat.md/design-decisions.md#Comparability contracts` requires published counterfactual evidence.

**What exists (committed-artifact):** `docs/reference/scripted-year-baseline.json` includes `soil-erosion-runoff-farmer` (seed 3, metric nav, `deltaCents` 142479, `pass: true`), resolving the old "no profitable erosion-aware proof" finding at artifact level.

**What is broken (source-verified + committed-artifact, Medium):** the spec is `soilLens('soil-erosion-runoff-farmer', 'soil.organicMatterPct + N', FERTILE, DEPLETED, ['conserved','eroded'])` (`lifecycle-drivers-environmental.ts:702-708`): a generic fertile/depleted state, not a tillage/residue or slope/runoff counterfactual. Its hashes and delta are identical to six other lenses. All three reference seeds are unprofitable (`scripted-year-baseline.json` attempts). F-4.

**Fix:** drive the counterfactual with real tillage policy and residue cover on a sloping field, holding other soil constant; publish a profitable seed and label the generic delta as a proxy.

**Verdict:** artifact proof exists but is not erosion-specific; profit consequence unproven.
