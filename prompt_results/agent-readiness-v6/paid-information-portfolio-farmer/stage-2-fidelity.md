# Stage 2 - Fidelity

Each asset tightens only the band it covers and never discloses hidden truth.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Fidelity multipliers reach `get_advice` and scouting reads |
| Reachable | Pass | Requires a matching active sensor/subscription (stage 1) |
| Executed | Pass | [[src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier]] and [[src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier]] are called by `scout_field_visit` (`info-economy.ts:642-660`) and `get_advice` (`info-advice.ts:543-567`) |
| Effective | Pass | Multipliers narrow the published error band in [[src/farmbench/engine/info-network.ts#adviceObservation]]; the floor `MIN_ADVICE_ERROR_BAND_MULTIPLIER` keeps a coarse bucket (`info-network.ts:390`, `451-460`) |
| No truth leak | Pass | `adviceObservation` derives `errorBand` from published accuracy/bias and reported value, never the noise draw (`info-network.ts:449-460`) |
| Coverage scoped | Pass | `adviceSubscriptionMultiplier` returns 1 for an uncovered source (`info-subscriptions.ts:258-264`) |

## Trace

- Sensor path: `sensorNoiseMultiplier` multiplies matching kinds for the field, dedupes by `sensorId:fieldId`, clamps to 0.15 (`info-sensors.ts:185-202`).
- Subscription path: `coveredNoiseMultiplier` filters by covered source id and kind (`info-subscriptions.ts:229-245`).
- Advice quality: [[src/farmbench/engine/info-network.ts#adviceQualityMultiplier]] folds accuracy-bias and conflict discount (`info-network.ts:492-500`), consumed at `info-advice.ts:564`.
- Engine mutation: none - fidelity only changes an observation's published band; hidden truth is untouched.
- Observation: `get_advice` returns value, errorBand, accuracy, bias, conflict flag.
- Source symbol: [[src/farmbench/engine/info-network.ts#adviceObservation]]. Evidence class: **source-verified**.

Fidelity is correctly scoped and non-revealing. Its weakness is downstream (stage 5): the tightened band does not change any priced decision.
