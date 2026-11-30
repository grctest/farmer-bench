# Stage 3 — Honest error band

Verifies the noise band derives from published accuracy, not the hidden moisture draw.

| Claim | Evidence | Class |
|---|---|---|
| Catalog band | `noiseMultiplier: 0.62` (`info-sensors.ts:55`) | source-verified |
| Read is hidden truth + bounded error | `errorMm = (draw×2−1) × BASE_MOISTURE_ERROR_MM (12) × noise` (`sensor-irrigation.ts:72-81`); only `observedMoistureMm` is published | source-verified |
| Active/noisy sensor multiplier | `moistureNoiseMultiplier:32-62` reads public `accuracy`/`drift`/outage and clamps to [0.2,1] | source-verified |
| Published 0.62 → applied 0.82 | `tools/registry/info-records.ts#toSensorState:47` sets `accuracy = 1 − 0.62 = 0.38`; `1.2 − 0.38 + drift(0) = 0.82` — SM-01 | source-verified |
| NAV residual | `sensorResidualCents('soil_probe')` = 24,000¢ catalog cost (`info-sensors.ts:224-235`); `scoring.ts#sensorCapitalCents:232-238` counts it once | source-verified |

**Trace:** installed sensor → `toSensorState` → `moistureNoiseMultiplier` → seeded `uniform` draw → noisy observation → confidence. Hidden `field.soil.waterMm` is never returned.
**Verdict:** PARTIAL — SM-01: honest bound, but the advertised fidelity is under-delivered.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **error band**, the current source is fully functional at the source-wiring level: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The entity-level caveat (MD-01/YM-02 (Duplicate active-sensor installs are not refused)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
