# Stage 3 — Fidelity effect

**Question:** does `subscriptionNoiseMultiplier` tighten actual readings once subscribed?

**Source-verified — yes, through two live paths.** `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` (lines 151-162) multiplies the multipliers of all active subscriptions (optionally filtered by kind), floored at 0.15. Catalog multipliers are 0.55–0.65.

- **Scouting readings:** `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` line 827 calls `scoutingSubscriptionMultiplier` (which delegates to `subscriptionNoiseMultiplier` for agronomy/weather kinds) and multiplies it with `sensorNoiseMultiplier` before passing `noiseMultiplier` into `createScoutingRecord`. The stored `observation.values`/`errorBand` genuinely change.
- **Advice readings:** `src/farmbench/tools/registry/info-advice.ts:436-441` calls `adviceSubscriptionMultiplier`, which returns 1 unless a subscription's `coveredSourceIds` includes the requested source, and otherwise applies only matching-kind multipliers (`info-subscriptions.ts:222-280`). That value enters `fidelityMultiplier` (line 445) and thus `adviceObservation`'s `value` and `errorBand`.

So the paid fidelity is not cosmetic metadata: it changes persisted scouting observations and the published advice value. `get_subscriptions`/`buildObservation` also publish the aggregate multiplier for transparency.

**Verdict:** functional. No finding.
