# Findings and fixes — limit-order-price-provenance farmer

Severity-ranked findings from a source-verified v2 re-audit of the limit/stop and base-price-provenance surfaces. Every section-4 symbol was opened and its callers traced across `src/`, `tests/` and the sanctioned `scripts/`. The fixed-seed probe could not run (`bun run farmbench smoke --seed 1` failed three times with injected `EIO reading ...` errors), so no runtime value is fabricated; evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. No live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | A wired night engine fills resting limits at the engine close, posts cash through `sellSpotLot` and updates buyer standing; the v1 "no fill engine" finding is fixed. | 3, 7 |
| F-02 | High | Base-price provenance is stored in market state but exposed by no tool; neither register holds a base-price row that backs a quoted price. | 1, 4, 5 |
| F-03 | Medium-High | `BASE_PRICES_CENTS`/peak days remain provisional code literals used by no-catalog and fallback paths, with no agent-visible warning. | 4, 5 |
| F-04 | Medium-High | Stop orders are still parked: no `place_stop_order` tool and no stop trigger, while a stale comment claims the whole limit/STOP fill engine is parked. | 2, 3, 7 |
| F-05 | Medium | `place_limit_order` returns `NOT_SIMULATED` with zero cash and no enabling tool; the night fill is invisible to a single-action agent. | 2, 7 |
| F-06 | Medium | Caller-price feedback is asymmetric: `sell_spot` rejects, `place_limit_order` silently stores an unreachable limit. | 6 |
| F-07 | Medium-High | The committed `limit_order_fill` artifact shows zero cash and no full-year fill evidence; no seed is profitable and prose drifts from the artifact. | 8 |
| F-08 | Info | Runtime seed-1 probe unreproducible (EIO / 9p); no runtime value is claimed. | all |

## F-01 — Info (verified working mechanics)

- **Evidence:** `settleLimitOrdersNight` (`src/farmbench/engine/market-system.ts:922-1013`) selects `kind === 'limit_order'` rows (`:926`), requires `quoteCents >= limitCents` (`:939-944`), executes at the engine quote via `sellSpotLot` (`:965-972`), emits `LIMIT_ORDER_FILLED`/`LIMIT_ORDER_EXPIRED` notices (`:974-1005`) and calls `recordSaleReputation` (`:985`). It is wired into the night tick at `:254`. Tests: `tests/unit/engine/p0-markets-core-integrity.test.ts:304,327`. [[lat.md/events-markets#Markets and prices]]
- **Effect:** a resting limit order is not cosmetic: it becomes real cash, a decremented lot and a buyer-standing update at Night. The caller's price is only a crossing threshold, so it cannot mint cash.
- **Fix:** none required for limits; keep the fill-under-seed-1 test as a regression guard.

## F-02 — High — provenance stored but not agent-visible; registers lack base-price rows

- **Evidence:** `marketPriceProvenance` (`src/farmbench/engine/markets.ts:326-335`) has no caller outside its definition; no tool in `src/farmbench/tools/**` references `priceProvenance`, and `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324-1360`) returns only `spotPriceCents`. `PROVISIONAL_REGISTER` (`src/farmbench/catalog/provisional.ts:53`) and `SOURCE_REGISTER` (`src/farmbench/catalog/source-register.ts:40`) are consumed by `scripts/calibration-report.ts:1063-1083` and `src/farmbench/validity/calibration.ts:1136,1545`, which check calibration-band `sourceId`s, not base prices. [[lat.md/catalog-domains#Registers and realism data]]
- **Effect:** an agent cannot answer "what source backs this quote?" through the tool surface, and the documented registers do not back the price it trades on.
- **Fix:** call `marketPriceProvenance` in `get_market_offers` and in `saleableLots`/`parkedOrders` rows; add crop-keyed base-price rows to both registers and resolve through `findSource` inside `createMarketState`.

## F-03 — Medium-High — provisional code-literal base prices remain in fallback paths

- **Evidence:** `BASE_PRICES_CENTS` (`src/farmbench/engine/markets.ts:167-173`) and `DEFAULT_PRICE_PROFILES` (`:180-241`) are hard-coded; `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:263-270`) tags them `sourceId: 'code-literal:...'`, `confidence: 'low'`. Catalogue values replace them only when `scenario.ts:376-400` supplies them to `createMarketState` (`:494`).
- **Effect:** no-catalog and tool-fallback paths still price from provisional literals with peak days that carry no citation; an agent cannot tell it is in that mode.
- **Fix:** expose a `priceSource`/`confidence` field per quote and fail a calibration band when a catalogued crop falls back to the literal profile. [[lat.md/validity#Calibration and performance]]

## F-04 — Medium-High — stop orders remain parked

- **Evidence:** `src/farmbench/engine/marketing-contracts.ts:1250-1255` states the limit/STOP fill engine is parked with no intraday seam; no `place_stop_order` tool is registered and no `kind: 'stop_order'` row is consumed by `settleLimitOrdersNight` (`market-system.ts:926`). The comment is now stale for limits, which are wired.
- **Effect:** the prompt's "limit/stop fills" surface is half-live; an agent trying the documented stop path hits a dead end.
- **Fix:** implement a `stop_order` kind with a published trigger band and a nightly branch, or remove stop claims from the docs; update the stale comment.

## F-05 — Medium — placement notice-only with no enabling tool

- **Evidence:** `place_limit_order` (`src/farmbench/tools/registry/markets.ts:233-271`) returns `code:'NOT_SIMULATED'`, `fillSimulated:false`, `cashEffectCents:0` (`:262-270`); tests pin this (`tests/unit/w4-inputs.test.ts:399-410`, `tests/unit/tools/wave-c-integrity.test.ts:84-90`). The result has no `enablingTool` pointing at observation or the night fill.
- **Effect:** a single-action agent sees no cash and no next step, even though the order rests for Night (F-01).
- **Fix:** add `enablingTool: 'get_observation'` and a `pendingFill` projection to the result.

## F-06 — Medium — asymmetric caller-price feedback

- **Evidence:** `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-102`); `sell_spot` rejects callers with `INVALID_SALE / CALLER_PRICING_IGNORED` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-143`), while `place_limit_order` stores `priceCents` as `amountCents` without an engine comparison (`markets.ts:255`).
- **Effect:** an unreachable limit silently rests; a forged `sell_spot` price fails closed. The agent receives two different feedback conventions for the same class of input.
- **Fix:** validate the limit against a published band around the current engine quote and reject out-of-band values with `engineQuoteCents` in the data, without letting the caller set the executed price. [[lat.md/tool-domains#Result codes]]

## F-07 — Medium-High — weak full-year evidence and prose drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `limit_order_fill` with `profitCents: 0` and no fill count; `tests/unit/runner/p0-driver-evidence.test.ts:73-81` asserts `targetValueFlowCents: 0` at placement. The full-year seeds are −470,673 / +883,993 / +1,511,275, while `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650.
- **Effect:** no published artifact proves a Night fill landed in cash during a 365-day year; docs disagree with the artifact.
- **Fix:** advance at least one Night in the mechanic scenario and publish `fills`/`fillCents`/standing delta; add a limit-driven year scenario with a NAV band; regenerate prose from the artifact.

## F-08 — Info — runtime probe unreproducible

- **Evidence:** `node_modules/.bin/bun run farmbench smoke --seed 1` failed three times with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/report.ts"`, `.../smoke.ts`, then `Module not found .../cli.ts` and a shell-level `Input/output error`. No live provider used.
- **Effect:** no runtime dispatcher value is claimed; all findings are source- or artifact-verified.
- **Fix:** re-run on a stable filesystem and append verbatim results.

## Resolved since v1

These v1 gaps were re-opened in current source and are **not** reported as open above:

- **v1 F-01 notice-only/no cash end-to-end** — placement remains notice-only, but the wired night fill at `src/farmbench/engine/market-system.ts:254,922-1013` now posts real cash, so the path is no longer a dead end.
- **v1 F-02 no fill engine** — `settleLimitOrdersNight` at `market-system.ts:922-1013` is live and tested at `tests/unit/engine/p0-markets-core-integrity.test.ts:304,327`.
- **v1 F-04 catalog provenance not projected** — `src/farmbench/engine/scenario.ts:376-400,494` passes `crop.provenance.economics` into `createMarketState`.
- **v1 F-06 caller-price rejection asymmetric** — `sell_spot` rejects callers (`markets-tool-sell-spot.ts:132-143`) and limit fills execute at the engine quote (`market-system.ts:937,965-972`).
- **v1 F-08 no observation of parked orders** — `parkedOrders` rows with crossing/engineQuote and `enablingTool` at `src/farmbench/engine/observe-views.ts:465-479`.

## Recommended fix order

1. **F-02** — expose provenance on quotes and add base-price register rows so the core provenance lens works.
2. **F-04** — implement or formally descope stop fills; fix the stale parked comment.
3. **F-07** — publish a Night-fill artifact and reconcile docs with the committed baseline.
4. **F-03, F-05, F-06** — warn on literal fallbacks and give placement/price errors an actionable vocabulary.
5. **F-08** — re-run a fixed-seed probe when the mount permits.
