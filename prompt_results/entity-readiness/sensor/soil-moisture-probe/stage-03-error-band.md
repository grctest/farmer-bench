# Stage 3 — Honest error band (`soil_moisture_probe`)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Catalog accuracy | published `noiseMultiplier = 0.62`; a device only improves fidelity, never reveals truth | `engine/info-sensors.ts:22–23, 48–58` |
| Info multiplier | `sensorNoiseMultiplier` multiplies active sensors of the requested kinds with a 0.15 floor | `info-sensors.ts:161–174` |
| Irrigation multiplier | `moistureNoiseMultiplier` derives from persisted `SensorState.accuracy/drift` with a 0.2 floor | `engine/sensor-irrigation.ts:31–61` |
| Mapping | `toSensorState` sets `accuracy = 1 − noiseMultiplier`, `drift = 0` | `tools/registry/info-records.ts:28–50` |
| Band | `errorMm = (draw×2−1) × BASE_MOISTURE_ERROR_MM(12) × noise`; hidden moisture never emitted | `sensor-irrigation.ts:72–94` |
| Residual | `sensorResidualCents('soil_probe')` = 24,000¢, at or below purchase cost | `info-sensors.ts:224–235`; `engine/scoring.ts:236` |

## Complete trace

- **Tool/action**: `get_sensors` publishes `noiseMultiplier` and active status; `scout_land` uses `sensorNoiseMultiplier` (info-economy.ts:585–603).
- **Registration/availability**: read/scout tools in `observe` domain, phase `*`.
- **Execution**: engine reads the hidden `field.soil.waterMm` and adds seeded bounded error; no caller can supply moisture or noise.
- **Scheduler/Night**: sensor expiry is date-derived; no nightly mutation of accuracy except drift seams.
- **Persisted state/invariants**: installs persist; accuracy bounded [0,1] by `clampUnit`.
- **Observation**: `observedMoistureMm`, `noiseMultiplier` and `confidencePct` disclosed; exact hidden moisture is not.
- **Ledger/NAV**: residual at cost prevents NAV mint.
- **Evidence limitation**: no seeded dispatcher probe of an actual reading; band arithmetic is source-derived.

All gates pass. SM-02 (dual seams) is a maintenance note, not a band defect.
