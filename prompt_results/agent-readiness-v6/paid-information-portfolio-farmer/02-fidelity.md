# Stage 2 - Fidelity

Each asset must tighten only the band it covers and never disclose hidden truth.

## Trace

- **Exposed.** `get_info_status`/observation `infoView` publishes active subscriptions, covered source ids, sensor records and noise multipliers; scouting, advice and trial tools report their multiplier.
- **Reachable.** Active sensors/subscriptions are filtered by the current `InfoDate`, so expired assets stop helping without needing a sweep.
- **Executed.** `sensorNoiseMultiplier` multiplies catalog noise for active sensors of the requested kinds, matching field-scoped sensors only to that field (farm-wide sensors apply everywhere), deduplicated by sensor+field, clamped to 0.15..1. `subscriptionNoiseMultiplier` does the same for active subscriptions, optionally filtered by kind. `adviceQualityMultiplier` folds the source's published accuracy/bias/conflict into 0.15..1.
- **Effective.** The multipliers feed the noisy draw for scouting (`createScoutingRecord`), advice (`info-advice.ts`), trial plot error and forecast resolution. They change the agent's observed value, not the hidden true state; a worse sensor cannot change the underlying crop truth.
- **Observable.** Coverage, lag, freshness/expiry and the next enabling tool are disclosed.
- **Settled.** No cash in the read path.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Sensor multiplier | scouting/status | `sensorNoiseMultiplier` | noise draw | sensors | [[src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier]] | source-verified |
| Subscription multiplier | advice/status | `subscriptionNoiseMultiplier` | noise draw | subscriptions | [[src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier]] | source-verified |
| Advice quality | advice | `adviceQualityMultiplier` | noise draw | - | [[src/farmbench/engine/info-network.ts#adviceQualityMultiplier]] | source-verified |
| Scouting consume | `scout_field` | info-economy handler | observation record | scouting history | [[src/farmbench/tools/registry/info-economy.ts]] | source-verified |
| Disclosure | observation | `buildObservation` | - | - | [[src/farmbench/engine/observe.ts]] | source-verified |

## Result

**Fully functional.** Fidelity is band-scoped, bounded and observation-only. Not runtime-probed.
