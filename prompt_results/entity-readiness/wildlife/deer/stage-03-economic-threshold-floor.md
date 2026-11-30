# Stage 3 — Economic threshold floor

**Verdict: fully functional — prior divergence resolved** (source-verified). `economicThresholdForSpecies:310-327` is the single authority using `wildlifeExposureDaysForSpecies:299-306`; `wildlifeFieldFactor:480` and `wildlifeTreatmentDecision:367` both consume it. A below-threshold deer observation is skipped in damage (`speciesPressure < pressureFloor`) and fails payback (`decision.treat === false`), so no silent control purchase. Gates all PASS. **Trace:** profile damage×exposure → threshold → damage gate + payback gate. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
