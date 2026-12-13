# Stage 1 - Orientation

Verdict: **works**. Available subscriptions and the enabling `subscribe` tool are surfaced before purchase.

## What the stage promises

`buildObservation` and the info reads should surface available subscriptions
and their enabling subscribe tool.

## What the code does

- `src/farmbench/engine/observe.ts#buildObservation` info slice (3430-3525):
  - `subscriptionIds` of active subscriptions (3455),
  - `availableSubscriptions` mapped from `SUBSCRIPTION_CATALOG` with cost,
    noise multiplier, duration, covered source ids and
    `enablingTool: 'subscribe'` (3463-3470),
  - `noiseMultiplier` from `subscriptionNoiseMultiplier` (3456-3459),
  - expired subscriptions surface `expiredSubscriptionIds`,
    `inactiveOfferId` and `enablingTool: 'subscribe'` (407-430 of info-advice.ts
    is the analogous advice path; the observation block is in observe.ts).
- `get_subscriptions` (`src/farmbench/tools/registry/info-economy.ts:552-585`)
  lists active subscriptions, the catalogue, the combined multiplier and the
  per-source fidelity multipliers.
- `get_info_network` (`observe.ts:1519-1531`) returns
  `informationNetworkSnapshot` with active subscriptions
  (`info-economy.ts:153`).

## What works

- Prices, coverage and the enabling tool are visible without buying.
- The combined multiplier is explicitly labelled "combined catalog multiplier
  (not per-source)" in `get_subscriptions` (info-economy.ts:574), so an agent is
  not misled about which source improves.

## Notes

- The info slice's `noiseMultiplier` aggregates every active subscription even
  when a subscription covers nothing relevant; the per-source truth is in
  `get_subscriptions`.
- Runtime: **not re-probed**.
