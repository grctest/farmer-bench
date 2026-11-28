# Stage 6 — Yield and profit

A fixed-seed 365-day year must reward keeping N out of loss pathways.

**Design intent:** `lat.md/design-decisions.md#Comparability contracts` requires paired careful/control evidence; `lat.md/enterprise-economics.md` covers returns.

**What exists (committed-artifact):** `docs/reference/scripted-year-baseline.json` publishes `wet-soil-nitrogen-loss-farmer` (seed 3, metric nav, `deltaCents` 142479, `pass: true`) with distinct careful/control hashes from a nitrate/ammonium-enriched starting state (`lifecycle-drivers-environmental.ts:709-715`).

**What is broken (source-verified + committed-artifact, Medium):** that spec still changes only the *starting* N pools (`{...FERTILE, nitrateNitrogenKgHa:80, ammoniumNitrogenKgHa:15}` vs `{...DEPLETED, nitrateNitrogenKgHa:5, ...}`); it does not exercise wet-spring retention timing or denitrification/leaching difference. All reference seeds are unprofitable. F-6.

**Fix:** publish a driver that applies the same N with and without `wetSpringRetentionFromHistory` on a saturated spring; report retained kg/ha and NAV delta on a profitable seed.

**Verdict:** proof shows pool sensitivity, not loss-pathway management.
