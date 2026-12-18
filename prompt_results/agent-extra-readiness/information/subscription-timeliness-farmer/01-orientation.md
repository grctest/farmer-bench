# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface available subscriptions and their enabling subscribe tool?

## Documented contract

`lat.md/information-programs.md#Sensors and subscriptions`: "The compact `info` slice in `buildObservation` labels its combined noise multiplier and each retained read's expiry and precision as advisory projection with `settlementInput: false`: reading material for the next call, never a sale or settlement input." `lat.md/tools.md#Observations` requires the agent to see relevant state plus enabling tools before acting; `lat.md/tools.md#Tool contracts and perception` requires enabling-tool hints to resolve to registered tools.

## Traced live chain

- `src/farmbench/engine/observe.ts#buildObservation` builds an `infoView` when `state.extendedSystems.infoNetwork` exists (line ~4112). It calls `activeSubscriptions(records, current)` (line 4119), `subscriptionNoiseMultiplier(records, current)` (line 4138), and publishes `availableSubscriptions` from `SUBSCRIPTION_CATALOG` with `id`, `costCents`, `noiseMultiplier`, `durationDays`, `coveredSourceIds`, `enablingTool: 'subscribe'` (lines 4145–4152). The whole `infoView` spreads `ADVISORY_PROJECTION_BASIS` (`settlementInput: false`).
- `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` (order ~78) publishes `subscriptions: SUBSCRIPTION_CATALOG` and `subscriptions: activeSubscriptions(records, current)` (lines 137, 153).
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` (`get_info_value`) publishes active subscriptions (line 139) and a `pricing.subscriptions` list derived from `SUBSCRIPTION_CATALOG` with `enablingTool: 'subscribe'` (lines 180–186).
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (`get_advice`) publishes each source's `costCents`, `lagDays`, `accuracy`, `bias` and `coveredBySubscription` (lines 362–378), and an expired-subscription hint `enablingTool: 'subscribe'` (lines 409–431).
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_weather_forecast`) publishes a `bandDetail: 'coarse'` + `enablingTool: 'subscribe'` hint when no `weather_premium` is active (lines 613–618).
- Enabling-tool integrity: `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` resolves `subscribe` against the names installed from `providerVisibleTools()` (`src/farmbench/tools/registry.ts` lines 968–973), so the hint is not a phantom.

## What works

The agent can discover subscriptions and the exact enabling tool from the primary observation, from `get_subscriptions`, `get_info_value`, `get_advice` and `get_weather_forecast`. Catalog data is state-derived, never caller-supplied.

## What is broken / missing

- **F2 (LOW):** the primary orientation surface omits the timeliness benefit. `buildObservation`'s `availableSubscriptions` (observe.ts ~4145–4152) and `info-value.ts`'s `pricing.subscriptions` (lines 180–186) expose `noiseMultiplier`, `costCents`, `durationDays`, `coveredSourceIds` and `enablingTool` but **not `lagReductionDays`** nor the waived fee amount. Only `get_subscriptions` publishes the full `SUBSCRIPTION_CATALOG` objects (info-economy.ts line 603), which do include `lagReductionDays`. An agent optimizing for timeliness must make a second dedicated read to learn that `market_news` and `agronomy_service` cut a source's lag by one day.
- **F4 (LOW):** the `infoView.noiseMultiplier` printed beside `availableSubscriptions` is the *portfolio* product (all active kinds, floored at 0.15), not the per-read fidelity; see [03-fidelity-effect.md](03-fidelity-effect.md).

## How to fix

Add `lagReductionDays` and a state-derived `waivedVisitCostCents` to `buildObservation`'s `availableSubscriptions` and to `info-value.ts`'s `pricing.subscriptions`, and name the `subscribe` tool description's timeliness benefit explicitly. Keep every value derived from `SUBSCRIPTION_CATALOG`. Rename `infoView.noiseMultiplier` to `portfolioNoiseMultiplier`.
