# Stage 7 — Profit

A fixed-seed 365-day year must make the calibrated rainfall regime consequential.

**Design intent:** `lat.md/design-decisions.md#Comparability contracts` and `lat.md/environmental-systems.md#Environmental readiness integration` require auditable careful-vs-neglect evidence.

**What exists (committed-artifact):** `docs/reference/scripted-year-baseline.json` publishes `lensCounterfactuals` including `rainfall-regime-farmer` (seed 3, metric `nav`, `deltaCents` 142479, `pass: true`). This resolves the old "no counterfactual driver" finding at the artifact level.

**What is broken (source-verified + committed-artifact, Medium):** the spec behind that lens is `soilLens('rainfall-regime-farmer', 'soil.N/P/K + organic matter', FERTILE, DEPLETED, ['wet-regime','dry-regime'])` (`runner/lifecycle-drivers-environmental.ts:695-701`). It changes generic soil fertility, not precipitation structure, and shares identical careful/control hashes and delta with six other lenses. Separately, all three reference seeds are unprofitable (`scripted-year-baseline.json` attempts: seed 1 −20,105,289c, seed 2 −26,548,381c, seed 3 −13,077,812c; `profitable: false`). There is no published profitable fixed-seed year in which a rainfall-regime adaptation is shown to pay. This is F-4.

**Fix:** add a driver that toggles regime-conditioned wet-state sequencing and storm-band timing while holding soil constant; publish paired NAV deltas plus at least one profitable seed, and label the existing FERTILE/DEPLETED delta explicitly as a generic proxy.

**Verdict:** counterfactual artifact exists but is not rainfall-specific; profit consequence unproven.
