# Stage 2 - Fidelity

Verdict: **Fully functional** for the stated gate (changes the agent's view, never hidden truth).

Goal: each asset tightens only the band it covers and never discloses hidden truth.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Sensor multiplier | `sensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:203`); product of active multipliers clamped to a 0.15 floor (per `lat.md/information-programs.md#Sensors and subscriptions`) | source-verified (symbol + floor doc) |
| Sensor consumers | `src/farmbench/tools/registry/info-economy.ts:679` (info read) and `:982` (status); `publishedSensorNoiseMultiplier` read by `src/farmbench/engine/sensor-irrigation.ts:215,352` for irrigation advice | source-verified |
| Subscription multiplier | `subscriptionNoiseMultiplier` (`src/farmbench/engine/info-subscriptions.ts:162`); consumed by `src/farmbench/engine/observe.ts:4137` and by advice fee/lag helpers in `info-subscriptions.ts:217-223` | source-verified |
| Advice quality | `adviceQualityMultiplier` (`src/farmbench/engine/info-network.ts:490`); applied to advice pricing in `src/farmbench/tools/registry/info-advice.ts:566` and published as `fidelity` in `src/farmbench/engine/quote.ts:73` | source-verified |
| Band disclosure | `adviceObservation` publishes a coarse 0.25-unit band from published bias/accuracy, never the realised noise draw (`lat.md/information-programs.md#Advice and rumours`) | source-verified (doc) |

## Gate results

- Exposed: pass - fidelity is read through registered tools, not a hidden field.
- Reachable: pass - requires a purchased asset from stage 1.
- Executed: pass - multipliers are pure functions over persisted sensor/subscription records.
- Effective: pass - the multiplier changes observation/advice noise, not canonical farm truth; `adviceObservation` derives its band from published parameters so hidden truth is not algebraically recoverable.
- Observable: pass - `get_sensors`/`get_subscriptions` and the observation `info` slice disclose the combined multiplier and expiry.
- Settled/durable: pass - records persist; expiry is dated through `infoNotExpired`.
- Repeatable: pass - stacking is clamped at the floor rather than driving error to zero.

Observation carried to findings: fidelity is effective on the *view*, but no settlement path consumes the improved view (see F110-01). That is a loop-completeness gap, not a fidelity-gate failure.
