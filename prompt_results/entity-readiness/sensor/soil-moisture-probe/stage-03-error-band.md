# Stage 3 — Honest error band

Verifies the noise band derives from published accuracy, not hidden moisture.

| Claim | Evidence | Class |
|---|---|---|
| Catalog band | `noiseMultiplier: 0.62` (`info-sensors.ts:54`) | source-verified |
| Read is hidden truth + bounded error | `errorMm = (draw×2−1) × BASE_MOISTURE_ERROR_MM (12) × noise` (`sensor-irrigation.ts:72-80`); `observedMoistureMm` is the only readout | source-verified |
| Active/noisy sensor multiplier | `moistureNoiseMultiplier:31-61` reads `sensor.accuracy`/`drift`/outage and bounds to [0.2,1] | source-verified |
| Published 0.62 → applied 0.82 | `toSensorState:47` maps `accuracy = 1 − 0.62 = 0.38`; `1.2 − 0.38 = 0.82` — SM-01 | source-verified |
| `sensorResidualCents` | maps `soil_probe` → 24,000¢ catalog cost (`info-sensors.ts:224-235`), NAV at `scoring.ts:236` | source-verified |

**Trace:** installed sensor → `toSensorState` → `moistureNoiseMultiplier` → seeded `uniform` draw → noisy observation → confidence. Hidden `field.soil.waterMm` is never returned.
**Verdict:** PARTIAL — SM-01: band is honest but smaller benefit than published.
