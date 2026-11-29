# Stage 3 — Economic threshold floor

**Verdict: fully functional — prior divergence resolved** (source-verified). `economicThresholdForSpecies:310-327` is the single authority consumed by `wildlifeFieldFactor:480` and `wildlifeTreatmentDecision:367`. A below-threshold goose observation is skipped in damage and fails payback, so no silent purchase. Gates all PASS. **Trace:** profile damage×exposure → threshold → damage + payback gates. **Evidence class:** `source-verified`.
