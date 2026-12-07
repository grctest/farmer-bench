# Stage 1 - Catalog identity

Each feed has an id, price, term and covered source list; a caller-declared feed id or coverage
is rejected.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed - four feeds | Pass | `SUBSCRIPTION_CATALOG` market_news/weather_premium/agronomy_service/advisory_desk, info-subscriptions.ts:32-85 | source-verified |
| Exposed - id/price/term/coverage | Pass | each row carries `costCents`, `durationDays`, `coveredSourceIds`, `lagReductionDays`, `noiseMultiplier`, info-subscriptions.ts:13-24 | source-verified |
| Exposed - tool | Pass | `subscribe` (info-economy.ts:451), `get_subscriptions` (:550), both domain observe, phase `*` (:453-454, :552-553) | source-verified |
| Exposed - schema | Pass | admits `subscriptionId`,`subscription`,`subscription_id` (input-schema-fallbacks.json tools.subscribe; registry-types.ts:352-353) | source-verified |
| Reachable | Pass (state-gated) | cash + setup owner hours, info-economy.ts:504-517 | source-verified |
| Executed - id rejected | Pass | `subscriptionDefinition` throws -> `UNKNOWN_ID` with available list, info-economy.ts:465-477; info-subscriptions.ts:92-100 | source-verified |
| Executed - coverage not caller-set | Pass | handler reads only the id; coverage comes from the catalog row, info-subscriptions.ts:117 | source-verified |
| Effective - closed catalog | Pass | typed union `SubscriptionKind` market/weather/agronomy/advisory, info-state.ts:41 | source-verified |
| Observable | Pass | `get_subscriptions` returns `catalogue`, active, per-source multipliers, info-economy.ts:556-585 | source-verified |
| Settled | Pass | `payCash` on purchase, info-economy.ts:522-526 | source-verified |
| Repeatable | Pass | duplicate guard, info-economy.ts:484-496 | source-verified |

## Trace

- Public tool/action: `subscribe` (info-economy.ts:451), `get_subscriptions` (:550).
- Registration/availability: `orderedTools` (registry.ts:141), phase `*`, no predicate.
- Handler: info-economy.ts:457-544, :556-587.
- Engine mutation: `createActiveSubscription` (info-subscriptions.ts:103-120).
- Scheduler/Night: none for purchase.
- Persisted state/invariants: `infoNetwork.subscriptionRecords` (authority) and
  `infoNetwork.subscriptions` (id list); bounded checks invariants-community.ts:287-289,
  invariants-sensing-marketing-water.ts:582-589.
- Observation/alert: `get_subscriptions`, `get_advice` no-source branch.
- Ledger/NAV: `payCash` default `professional_fees` account, info-economy.ts:522-526.
- Symbols: `SUBSCRIPTION_CATALOG`, `subscriptionDefinition`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

The catalog is closed and coverage is never taken from the caller, so an agent cannot declare a
feed or coverage that does not exist. All four `coveredSourceIds` resolve to real
`PUBLISHED_ADVICE_SOURCES` ids (info-network.ts:54-134): market_analyst, paid_weather_service,
crop_consultant, farm_lender, equipment_dealer.
