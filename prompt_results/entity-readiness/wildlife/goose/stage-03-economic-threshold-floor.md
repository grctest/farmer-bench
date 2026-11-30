# Stage 3 — Economic threshold floor

**Verdict: fully functional — prior divergence resolved** (source-verified). `economicThresholdForSpecies:310-327` is the single authority consumed by `wildlifeFieldFactor:480` and `wildlifeTreatmentDecision:367`. A below-threshold goose observation is skipped in damage and fails payback, so no silent purchase. Gates all PASS. **Trace:** profile damage×exposure → threshold → damage + payback gates. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events-breadth.ts`, `events.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
