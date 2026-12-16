# Stage 2 — Threshold

Question: does `siloHeatingRisk` apply the shared grain threshold and the lower oilseed threshold from state?

## What works

- **source-verified** `siloHeatingRisk(moisturePct, temperatureC, hours, oilseed)` requires all three to exceed the gate: grain gate (`SILO_HEATING_GRAIN_THRESHOLDS`) or, for oilseed, `SILO_HEATING_OILSEED_THRESHOLDS` (15% moisture, 15 °C, 12 h) - strictly lower than the grain gate. It validates inputs and throws on out-of-range values.
- **source-verified** the Night market pass passes `lot.storageQuality?.handlingClass === 'oilseed'`, so an oilseed lot really uses the lower gate (the prompt's "oilseed threshold in the loss predicate" is resolved).
- **source-verified** the same constants are reused by the event proposal, so a future event cannot disagree with the notice.

## Gaps

- The thresholds are provisional (estimate/low) and registered only as a doc comment, not in `PROVISIONAL_REGISTER`.
- The AND predicate is a sharp cliff: at exactly the threshold nothing happens, one hundredth above all three triggers a full loss rate.

## Fix

- Register the grain/oilseed gates in the provisional register with a calibration band, and consider a graded risk score instead of a boolean.

## Evidence

**source-verified**; the "shared with the event" claim is **committed-artifact** (the module's own doc comment).
