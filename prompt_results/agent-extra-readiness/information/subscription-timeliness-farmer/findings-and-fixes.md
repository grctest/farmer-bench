# Findings and fixes — subscription timeliness

All findings are **source-verified**; no runtime probe was executed (`bun` unavailable).

## MEDIUM-1 — Lag/timeliness has no delivery effect outside market topics

`src/farmbench/tools/registry/info-advice.ts:532-543` stages a pending `PriceSignal` only when `marketTopic = isAdviceTopic(topic)`. Weather and equipment topics get `pending === null`, so `advisedLagDays` changes only `stalenessMultiplier` and `provisionalLabelDay`; no `signalRef`/`dueAt` is issued and `advanceAdviceNight` never delivers them. The response still hardcodes `decisionUsable: false` (line 598) while setting `decisionUsableAt: current` (line 599), an unusable contradiction.

**Fix:** create a pending request for every priced topic and have `advanceAdviceNight` resolve each topic's stored truth, or set `decisionUsable: true` for `pending === null` reads and describe lag as display-only for those topics.

## LOW-2 — Observation advertises `get_advice` but not `subscribe` as the enabling tool

`buildObservation.infoView` (`src/farmbench/engine/observe.ts:2414`) sets `enablingTool: 'get_advice'`, and `get_subscriptions` (`registry/info-economy.ts:511-527`) publishes the catalog without an enabling-tool hint. An agent that sees a noisy reading is not pointed to the `subscribe` tool that would fix it.

**Fix:** add `enablingTool: 'subscribe'` to the subscription block in `infoView` and to `get_subscriptions`.

## LOW-3 — Aggregate `noiseMultiplier` can be mistaken for the per-source multiplier

`get_subscriptions` and `buildObservation` publish `subscriptionNoiseMultiplier(...)` — the product of all active subscription multipliers, floored at 0.15 — while `get_advice` uses the coverage-scoped `adviceSubscriptionMultiplier` (1 for an uncovered source). The two numbers differ for every bundle because only some catalog `coveredSourceIds` match a given source.

**Fix:** rename the published field to `aggregateNoiseMultiplier` and add `adviceMultiplierBySource` keyed by `PUBLISHED_ADVICE_SOURCES`, using `adviceSubscriptionMultiplier`.

## Verified working (no fix needed)

- `subscRibe` debits cash/owner hours and persists a dated, capped subscription record.
- `advisedVisitCostCents` waives covered visit fees via a real ledger posting.
- `advisedLagDays` shortens `dueAt` and tightens the immediate read; `advanceAdviceNight` enforces delivery date.
- `subscriptionNoiseMultiplier`/`adviceSubscriptionMultiplier` change actual scouting and advice values.
- A delivered price signal moves `sell_spot` only within `ADVICE_SALE_PRICE_CAP_BPS`.
