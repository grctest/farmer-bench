# Stage 5 — Weight advice

**Question:** Does live-animal weight-class advice actually inform sale timing?

## Intended behavior (lat.md)

`lat.md/events-markets.md#Markets and risks#Market report rhythm` says `market-rhythm.ts#weightClassAdvice` "covers live-animal weight classes", alongside `cashBidCents` and report-day price steps, and that the `manage_markets` tool group exposes it. `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` says grade- and quality-adjusted prices reach cash through settled sale paths. `lat.md/livestock-systems.md#Livestock systems#Nutrition and growth` defines growth curves and market weights via `COHORT_MARKET_WEIGHT_KG`.

## What works now

- **The advice tool exists and is callable.** `manage_markets action=weight` is registered in `src/farmbench/tools/registry/market-rhythm.ts:63-95` and calls `weightClassAdvice`. Verified seed 1: `species:'feedlot', weightKg:470` → `{species:'cattle', cls:'target', advice:'sell', targetKg:620}`; `species:'swine', weightKg:100` → `{species:'hog', cls:'target', advice:'sell', targetKg:120}`. Species aliases feedlot/beef_cow_calf/dairy_cow→cattle and swine/pig→hog are normalized (`:64-75`).
- **The underlying weight data exists in the engine.** `COHORT_MARKET_WEIGHT_KG` (`src/farmbench/engine/livestock-health.ts:162-166`) publishes target weights (broiler 3.5 kg, feedlot 650 kg, swine 140 kg) and `cohortStatus` reports `readyForMarket` and `daysToMarket` (`:229-265`), so a correct adviser could be built from current state.
- **Slaughter pricing is weight-sensitive.** `send_to_processing` multiplies live weight by dressing percentages (62% feedlot, 74% swine, 72% broiler) to compute per-head payouts (`src/farmbench/tools/registry/markets.ts:1483-1502`), so waiting for weight genuinely changes cash.

## What is broken or missing now

- **PA-4: the adviser cannot serve the persona's main animal.** `weightClassAdvice` only accepts `'cattle' | 'hog'` (`src/farmbench/engine/market-rhythm.ts:150-162`), and `WEIGHT_CLASSES` only has those two keys (`:30-33`). `manage_markets action=weight species='layer'` returned `VALIDATION_ERROR {species:'layer'}`; broiler and sheep are also rejected. The cull-and-meat seller's primary sale-ready stock is spent hens and broilers, so the one tool that claims to time live-animal sales cannot assess them.
- **PA-4: the advice is not actually a timing signal.** `weightClassAdvice` returns `cls:'target'` and `advice:'sell'` for any weight between `lightKg` and `heavyKg`, regardless of the published `targetKg`. Verified: a 470 kg feedlot animal (target 620 kg) is reported as `cls:'target', advice:'sell'`; the `wait` branch only fires below `lightKg` (450 kg). An agent following the advice sells 150 kg short of target, forfeiting dressing-weight revenue, even though `cohortStatus` would say `readyForMarket:false`.
- **No price-vs-weight comparison.** `manage_markets action=bid` returns `bidCents:null` for `crop:'cattle'` (PA-7), so the adviser cannot weigh waiting for weight against a quoted price; it emits a binary label with no economics.

## Exact fixes

- PA-4 — Extend `WEIGHT_CLASSES` and the `weightClassAdvice` species union in `src/farmbench/engine/market-rhythm.ts:30-33,150-162` with `poultry`/`layer` and `broiler`/`sheep` bands derived from `COHORT_MARKET_WEIGHT_KG`, and accept those species in `src/farmbench/tools/registry/market-rhythm.ts:64-75`.
- Change the classification to depend on the target: below target by more than a published tolerance → `{cls:'light', advice:'wait'}` with `daysToMarket` when cohort data is available; within tolerance or above → `sell`; far above `heavyKg` → `heavy/sell` with a discount warning. A 470 kg feedlot animal with target 620 kg must not be advised to sell. Cite `lat.md/events-markets.md#Markets and risks#Market report rhythm`.
- Wire a per-species cash bid (PA-7) into the same tool response so the agent sees `net if sold now` versus `expected net at target`, and surface the advice in `buildObservation.outlets` (PA-6).
