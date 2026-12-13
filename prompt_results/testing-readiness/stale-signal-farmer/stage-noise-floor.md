# Stage: sensor stacking and the noise floor

Information path: buying every sensor/subscription tier must not drive advice
error to zero.

Docs: `lat.md/information-programs.md#Sensors and subscriptions`,
`lat.md/providers.md#Fidelity and perturbation`.

## Source authorities

- `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`: five devices with
  `noiseMultiplier` 0.72 / 0.62 / 0.6 / 0.5 / 0.7.
- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (`:185-202`):
  multiplies active, kind-matching, field-matching devices, deduplicates by
  `sensorId:fieldId`, then returns `max(0.15, min(1, product))`.
- `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`
  (`:162-173`) and `#coveredNoiseMultiplier` (`:226-248`) apply the same
  `max(0.15, min(1, ...))` clamp; `adviceSubscriptionMultiplier` (`:256-296`)
  grants fidelity only for subscriptions covering the actual source id.
- `src/farmbench/tools/registry/info-advice.ts` (`:559-567`) composes
  sensor x subscription x source-quality x knowledge-flag fidelity and floors
  the product at `0.15` again.

## Verified behavior

- Full hardware stack: `0.72 * 0.62 * 0.6 * 0.5 * 0.7 = 0.0937` -> clamped to
  `0.15`. Four subscriptions `0.65 * 0.6 * 0.65 * 0.55 = 0.139` -> `0.15`.
  Combined product is clamped to `0.15`, so the noise multiplier and the
  band-derivation fidelity never reach zero.
- Duplicate records of one sensor on one field cannot multiply twice
  (`seen` set in `sensorNoiseMultiplier`), and `hasActiveSubscription` blocks
  duplicate active subscription ids.
- The floor is a multiplier on noise, not a claim of zero noise: the residual
  draw remains `uniform(...)` scaled by at least `0.15`, so a perfect
  reconstruction cannot rely on zeroing the noise term.
- Note (defense in depth): `info-network.ts#adviceObservation` itself takes
  `noise` as a parameter and only floors the *band* multiplier; the noise floor
  is enforced by the `get_advice` composition above, not by the pure helper.
  A future caller that passes `fidelityMultiplier = 0` and a small noise would
  still get a band floored at 0.15, but the noise term would be caller-chosen.
  No current caller does this.

Runtime: not re-probed.
