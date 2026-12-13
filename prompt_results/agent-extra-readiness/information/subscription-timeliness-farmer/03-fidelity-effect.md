# Stage 3 - Fidelity effect

Verdict: **works**. Active subscriptions tighten real reading noise through per-source multipliers.

## What the stage promises

`subscriptionNoiseMultiplier` should tighten actual readings once subscribed.

## What the code does

- `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`
  (162-173) multiplies each active subscription's `noiseMultiplier` (optionally
  filtered by kind) and clamps to the 0.15 floor.
- Live consumers:
  - `src/farmbench/engine/observe.ts:3456-3459` - the info-slice readout;
  - `src/farmbench/tools/registry/info-economy.ts:571` - `get_subscriptions`;
  - `src/farmbench/tools/registry/info-economy.ts:955` - strip-trial creation
    noise, together with `sensorNoiseMultiplier`;
  - `src/farmbench/engine/info-subscriptions.ts#scoutingSubscriptionMultiplier`
    (211-226) -> `scout_field_visit` (`info-economy.ts:656`) and field work
    (`src/farmbench/tools/registry/field-work.ts:853`).
- The advice path uses the per-source sibling
  `adviceSubscriptionMultiplier` (256-296) in
  `src/farmbench/tools/registry/info-advice.ts:550-568`, which multiplies only subscriptions covering the source id and a matching kind. It is published per source by `get_subscriptions` (579-585).

## What works

- A paid subscription changes real reading noise, not only metadata: it feeds
  the fidelity multiplier that scales the advice error and the scouting error.
- Coverage is enforced: an unrelated bundle grants no fidelity
  (`coveredNoiseMultiplier`, 233-249; the doc comment at 251-255 notes the old
  default branch granted `advisory` fidelity to every unmatched kind).
- Stacking is floored at 0.15, so subscriptions cannot reach perfect truth.

## Notes

- `subscriptionNoiseMultiplier` is the aggregate readout; the per-source
  fidelity the agent actually gets from `get_advice` is
  `adviceSubscriptionMultiplier`. Both are live.
- Runtime: **not re-probed**.
