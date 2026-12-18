# Stage 1 — Orientation

**Stage verdict: Fully functional** (technical only; runtime not re-probed).

The agent must see current prices, seasonal/report context, noisy cash bids, weight-class advice, inventory and delivery windows before committing to a timing plan. All three public reads are registered once, provider-visible, reachable in the opening state, and return engine state without accepting caller-controlled prices.

## Evidence matrix

| Gate | Evidence | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | One entry each, no placeholder, provider-visible | `src/farmbench/tools/registry/observe.ts#get_market_prices` (order 19, phase `'*'`); `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (order 114.0, `manage_markets`, phase `'M/A/E'`); `src/farmbench/tools/registry/observe.ts#get_observation` (order 0, phase `'*'`). `TOOL_BY_NAME` throws on duplicate names (`registry.ts#908–917`). | source-verified |
| Schema | `get_market_prices`/`get_observation` are generated closed schemas (`registry.ts#fallbackInputSchema`, `input-schema-fallbacks.json` keys include `action`, ids, paging/date filters). `manage_markets` generated keys: `['action','crop','cropId','crop_id','weightKg','species']` plus `COMMON_TOOL_ARG_KEYS` (`lotId`, `herdId`, etc.) narrowed by `mutationToolArgKeys`; `action` is always kept (`registry.ts#404`). | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry.ts#mutationToolArgKeys` | source-verified |
| Reachable | `providerVisibleTools` admits all (`placeholder !== true && agentSafe !== false`); no phase prerequisite, domain prerequisite or `available` predicate on any of the three; `manage_markets` is present in M/A/E, absent in night/reflection. | `registry.ts#962–969`, `#1054–1088`; `registry-types.ts#isToolAvailableInPhase` | source-verified |
| Executed | `get_market_prices` returns `state.market ?? createMarketState()`; `get_observation` invokes `buildObservation`; `manage_markets` dispatches by `action` to `calendar`, `bid`, `weight`, `enable`. | `observe.ts#895–899`; `market-rhythm.ts#63–271`; `engine/observe.ts#buildObservation` | source-verified |
| Effective | `calendar` reports `MARKET_REPORTS` plus opted-in alert ids; `bid` returns a seeded ±2% noisy quote around the close or a lot-anchored `spotQuoteForLot` with spread and `enablingTool: sell_spot`; `weight` uses `herd.avgWeightKg` when `herdId` is supplied and rejects non-cattle/hog species. | `engine/market-rhythm.ts#cashBidCents` (268–291), `#weightClassAdvice` (294–309), `#marketRhythmAlerts` (312–334); `market-rhythm.ts#79–268` | source-verified |
| Observable | Alerts for upcoming reports only when the rhythm seam exists; bid result names a unit and `sell_spot`; weight result names `send_to_processing` on a sell verdict; non-bushel lots rejected through `bushelOnlyLotBlock`. | `market-rhythm.ts#97–119,131–133,263–266`; `engine/market-sale-paths.ts#bushelOnlyLotBlock` | source-verified |
| Settled/durable | These are read-only tools; no ledger/NAV mutation. `enable` is the only state mutation here and stamps `extendedSystems.marketRhythm` (traced in Stage 5). | `market-rhythm.ts#64–69` | source-verified |

## Complete trace

| Public tool / action | `get_market_prices`; `manage_markets action=calendar\|bid\|weight`; `get_observation`. |
|---|---|
| Exact schema | `get_market_prices`: generated closed schema, read-surface keys (`action`, `cursor`, `limit`, ids, date filters). `manage_markets`: generated keys above; `get_observation`: generated read keys plus `includeProvenanceGapReport` when opted in. |
| Registration & availability | `observeToolEntries` order 0/19, phase `'*'`; `marketRhythmToolEntries` order 114.0, phase `'M/A/E'`, domain `markets`. `availableToolsForState` admits all in the opening state. |
| Handler | `observe.ts#895–899`; `market-rhythm.ts#54–272`; `engine/observe.ts#buildObservation`. |
| Engine mutation | None for the reads; `enableMarketRhythm` only for `action='enable'`. |
| Scheduler/Night caller | `calendar` is a projection of `MARKET_REPORTS`; the report application is Night-side (Stage 5). |
| Persisted state & invariants | Reads `state.market`, `state.inventory`, `state.livestock`, `extendedSystems.marketRhythm`; no write. |
| Observation/alert | `marketRhythmAlerts`; `get_observation` projects notices/deadlines/opportunities. |
| Ledger/NAV settlement | None. |
| Evidence class | source-verified (static). Runtime not re-probed. |

## Notes

- `get_market_prices` returns the whole `MarketState` (including `closeHistory` and `priceProvenance`); this is persisted market truth, not a hidden oracle, and settlement re-reads the same field.
- `manage_markets action=weight` accepts a legacy caller `weightKg` when no `herdId` is given. This persona runs no livestock, so the path is advisory-only and does not affect its loop. [source-verified]
- No finding is raised in this stage.
