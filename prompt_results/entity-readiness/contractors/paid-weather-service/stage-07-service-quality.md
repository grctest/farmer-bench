# Stage 7 - Service quality and gates

Verdict: **Partially functional.** The draw and multipliers are applied, but the heat alert has no gate.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Accuracy/bias draw applied | `adviceObservation` with the source's published accuracy/bias | source-verified |
| Sensor multiplier applied | `weatherSensorMultiplier(info.sensors, current)` (`info-advice.ts:552-557`) | source-verified |
| Subscription multiplier applied | `adviceSubscriptionMultiplier(...)` | source-verified |
| Source-quality multiplier applied | `adviceQualityMultiplier(source.id)` | source-verified |
| Risk-rate multiplier applied | `adjustedRiskRate(1, knowledgeFlags)` | source-verified |
| Frost gate is real | `registry-work-orders.ts:676-707` | source-verified |
| Storm gate is real when referenced | `:603-650` | source-verified |
| Heat is advisory only | `:631-635` (PW-01) | source-verified |
| A false forecast has a consequence | the actual weather window still gates; a wrong frost read only adds a block | source-verified |

## Trace

Fidelity chain -> observation -> topic data -> work-order gate (frost/storm) or advisory (heat).

## Notes

- The paid forecast cannot override the actual weather state; it can only add caution.
