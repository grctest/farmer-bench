# Findings and fixes — limit-order-price-provenance farmer

Severity-ranked findings from a source-verified audit of the two documented price surfaces. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, including the dispatcher route, the `scheduled` queue consumers, the nightly price step, sale settlement into cash/receivables/NAV/buyer standing, and the provenance registers. One fixed-seed driver probe was attempted; it aborted before producing a score (F-12), so no probe result is claimed. No live model provider was invoked. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `place_limit_order` is notice-only: records caller price into a dead `scheduled` queue; no cash, inventory, receivable or standing effect. | 2, 7 |
| F-02 | **Critical** | No fill engine and no stop-order tool; limit path is explicitly "parked"; `'limit'` sale path has no consumer. | 3 |
| F-03 | High | Hard-coded `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` fallbacks and seasonal peaks carry no source; only live seeding is catalog-derived. | 4, 8 |
| F-04 | High | Catalog `provenance.economics` is never projected into market state, `get_market_prices` or observation. | 1, 4 |
| F-05 | High | `PROVISIONAL_REGISTER` and its helpers have no production caller; no base-price row. | 5 |
| F-06 | High | `SOURCE_REGISTER` has no base-price source row; production consumers only verify calibration bands. | 5 |
| F-07 | Medium-High | Caller-price rejection is asymmetric: `sell_spot` rejects `priceCents`; `place_limit_order` accepts it without an engine comparison. | 6 |
| F-08 | Medium-High | No observation/opportunity surfaces limit orders, resting orders or price provenance; opportunity doc/code drift. | 1, 7 |
| F-09 | Medium | Real cash/receivable/grade/reputation settlement exists but is unreachable from a resting order. | 7 |
| F-10 | **Critical** | No fixed-seed year shows any fill; all three baseline seeds are unprofitable and no order-driven driver exists. | 8 |
| F-11 | Info (works) | Spot sale settlement, engine quote, caller-price rejection on `sell_spot`, nightly price path, catalog base-price seeding, buyer standing, 1460-tick clock. | all |
| F-12 | Info (probe) | Seed-1 driver probe did not reproduce EIO; it aborted with a canonical-JSON error before a score, so no runtime fill evidence. | 8 |

---

## F-01 — Critical — `place_limit_order` is a notice-only, dead-queue write

- **Evidence:** `src/farmbench/tools/registry/markets.ts:769-786` appends `{id:'SCHED-…', dueDay:expiresDay, kind:'limit_order', amountCents:priceCents}` to `state.scheduled` and returns `status:'resting', fillSimulated:false, cashEffectCents:0`. `ScheduledItemState` is a generic string-kinded queue (`engine/state/record-state.ts:44-57`); no `src/` consumer filters on `limit_order` — consumers use `input_delivery` (`engine/input-market.ts:878-884`), `prevented_planting` (`engine/insurance-engine.ts:273-279`), `coop_capital_call` (`engine/coop-system.ts:49-55`), `credit_disbursement` (`engine/finance.ts:420-426`), `collection` (`engine/marketing-contracts.ts:86-93`). `assertScheduledItems` skips unknown kinds (`engine/state/invariants-extra.ts:613-616`). The no-op is pinned by `tests/unit/tools/wave-c-integrity.test.ts:82-97`.
- **Effect:** an agent's order has no cash, inventory, receivable, NAV or reputation effect and never expires or fills; the persona's entire strategy is inert. [[lat.md/tool-domains#Tool domains#Work-order tools]]
- **Fix:** either implement a fill consumer (F-02) that settles through `sellSpotLot` and emits a fill notice, or remove the tool from the provider-visible registry and rename it `note_price_target` so agents are not invited to build on a dead endpoint. Add a `cancel_limit_order` path and expire notices on `dueDay`.

## F-02 — Critical — no fill engine and no stop-order tool

- **Evidence:** exhaustive greps for `limit_order`, `place_limit`, `fillSimulated`, `limitOrder`, `stopOrder`, `stop_order`, `stop_loss`, `triggerPrice`, `fillPrice` across `src/` yield only the tool registration (`markets.ts:763,774,783`) and the comment at `src/farmbench/engine/marketing-contracts.ts:953-958`: "limit/STOP fill engine is parked — markets.ts carries spot closes and forward/HTA/basis/min-price rails only, with no intraday price-path seam for resting-stop fills." `SalePath` includes `'limit'` (`engine/market-sale-paths.ts:7-15`) but no function consumes it. `stepMarketPrices` is live (`engine/market-system.ts:135-141`, `engine/markets.ts:253-322`) but nothing compares a resting price to its close.
- **Effect:** there is no way for a limit or stop order to become a sale; the price path exists but has no order-side consumer. [[lat.md/events-markets#Markets and risks#Markets and prices]]
- **Fix:** add `fillRestingOrders` after the price step in `createMarketSystem` and register it in `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; evaluate crossing against the new close, price via `counterpartySalePriceCents` + `settledLotPriceCents`, and settle with `sellSpotLot`. Add a stop trigger field and tool or delete all stop-related claims. Add a seeded crossing test asserting a ledger entry and non-zero cash effect.

## F-03 — High — hard-coded base-price fallbacks and seasonal peaks have no source

- **Evidence:** `BASE_PRICES_CENTS` (`engine/markets.ts:108-114`) and `DEFAULT_PRICE_PROFILES` (`:116-182`) are source literals; they back every `state.market ?? createMarketState()` fallback (e.g. `tools/registry/observe.ts:743-752`, `tools/registry/advanced-systems.ts:135,288,512,742,884,1023,1207`) and are the default profile argument of `seasonalMarketFactor` (`markets.ts:226-250`). Live seeding does override cents from catalog (`engine/scenario.ts:331-339,425`; corn 460c vs code 500c, soybean 1150c vs 1200c), but peak days (corn 150/225, wheat 85/130) remain literals and carry no `sourceId`/`confidence`.
- **Effect:** an agent cannot tell whether a quote came from catalog data or a code literal, and cannot explain its day-to-day seasonal movement. [[lat.md/catalog-domains#Catalog domains#Products, markets, and finance]]
- **Fix:** move the base-price profiles into a validated market catalog table with source and confidence, keep literals only as test fixtures, source the seasonal peak days, and fail closed when `createMarketState` receives a crop with no catalog/source entry.

## F-04 — High — catalog provenance never reaches the agent

- **Evidence:** crop JSON carries `provenance.economics = {source:'estimate', confidence:'low'}` (schema `catalog/schemas.ts:228-239`; data `catalog/data/crops/corn.json`); no tool or observation reads `.provenance.economics` (greps across `src/farmbench/tools/` and `engine/observe.ts` return none). `MarketState` has only `pricesCents`, `priceProfiles`, `lastClose`, `contracts`, `positions` (`engine/markets.ts:19-26`), and `get_market_prices` returns that object verbatim (`tools/registry/observe.ts:748-752`).
- **Effect:** the persona's provenance check is impossible: base price is observable, its source is not. [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]
- **Fix:** extend `MarketPriceProfile` with the catalog provenance fields, populate in `createMarketState`, and return them from `get_market_prices` plus a price-source line in `buildObservation`.

## F-05 — High — `PROVISIONAL_REGISTER` is dead data for base prices

- **Evidence:** `PROVISIONAL_REGISTER` (`catalog/provisional.ts:52-836`) has no `src/` caller outside its own module; `assertProvisionalRegister` (`:873`), `untaggedProvisional` (`:889`) and `assertProvisionalCoverage` (`:899`) are uncalled in production (only `tests/unit/catalog/source-register.test.ts:101-113` and `scripts/calibration-report.ts:1064-1083`). It contains FSA/RMA/fee estimates (`:683-709`) but no market base-price entry.
- **Effect:** a documented helper set with no live consumer cannot make base-price estimates auditable; it is exactly the "published helper with no caller" defect the brief asks to find. [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]
- **Fix:** register each base price as a provisional estimate bound to `catalog/.../crops/<crop>.json#provenance.economics`, and call `untaggedProvisional`/`assertProvisionalCoverage` from the catalog loader so untagged prices fail load.

## F-06 — High — `SOURCE_REGISTER` does not back the engine's base-price literals

- **Evidence:** `SOURCE_REGISTER` (`catalog/source-register.ts:40-1314`) has no base-price constant; `REQUIRED_SOURCE_CONSTANT_IDS` (`:1321-1409`) omits one. Its only `src/` consumers are `validity/calibration.ts:1136,1530` via `findSource` (`:1461-1466`), verifying calibration-band sources; `assertSourceRegister`, `aggregateCoverage` and `summarizeProvenance` have no production callers. `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` are uncited.
- **Effect:** a source-register audit can pass while every base price remains unsourced, so the provenance story is incomplete for this persona. [[lat.md/validity#Validity#Publication gates]]
- **Fix:** add `market-base-price-<crop>` source rows with the catalog provenance citation, extend the required-id list, and have `createMarketState` resolve the source (fail closed when missing).

## F-07 — Medium-High — caller-price rejection is asymmetric

- **Evidence:** `sell_spot` rejects caller `priceCents` before pricing (`tools/registry/markets.ts:185-194`), `sign_marketing_contract` rejects `price`/`priceCents` (`:860-878`), and `settledLotPriceCents` states no caller mark can enter (``engine/market-sale-paths.ts:101-190`). By contrast `place_limit_order` stores `numberArg(input,'priceCents',0)` verbatim with no crop or quote lookup (`markets.ts:771-778`). `createMarketState` accepts an arbitrary base-price map with only a positive-integer check (`engine/markets.ts:198-213`).
- **Effect:** the same provider-facing `priceCents` argument is rejected on one tool and silently archived on another, so a mis-set limit price is neither caught nor used. [[lat.md/validity-evidence#Validity evidence#Capabilities and disclosure]]
- **Fix:** reject caller price on `place_limit_order` (or derive and store the engine quote), require `crop`, add an engine-quote field to the result, and validate `createMarketState` base prices against catalog ids/sources.

## F-08 — Medium-High — no order or provenance signals in observation

- **Evidence:** `buildObservation` projects opportunities from `visibleProfitOpportunities` (`engine/observe.ts:1120,1215-1222`); sale-related entries are `contract_sale`, `hedge_futures`, `negotiation`, `market_rhythm` with no `place_limit_order` (`engine/profit-opportunities.ts:266-288`). No observation block lists resting orders (`observe.ts:667,1208-1338`) and no tool returns a base-price source. The documented "up to four" opportunities in [[lat.md/tools#Agent tools#Observations]] drifts from the live cap of 8 (`observe.ts:45`).
- **Effect:** a text-only agent relying on labelled opportunities never learns of the order path and cannot audit its resting orders or price sources.
- **Fix:** add a `limit_order` opportunity with `tool:'place_limit_order'`, a `restingOrders` view with quote/expiry/source, and reconcile the opportunity cap with docs.

## F-09 — Medium — settlement machinery is real but unreachable from an order

- **Evidence:** `sellSpotLot` debits cash/receivables and credits `crop_sales` with inventory reduction (`engine/markets.ts:376-502`); `sell_spot` calls it and records standing (`tools/registry/markets.ts:518-543`; `engine/reputation.ts:154-161`); `settleDueCollections` posts `kind:'collection'` rows to cash (`engine/marketing-contracts.ts:81-129`). No `sellSpotLot` caller is reachable from `place_limit_order`, which returns `cashEffectCents:0`.
- **Effect:** grade, drying, shrink, premium and reputation effects that do reach cash on the spot path cannot be triggered by a limit/stop order. [[lat.md/finance#Finance and capital#Ledger]]
- **Fix:** route fills through `sellSpotLot`/receivables with `settledLotPriceCents` and `recordSaleReputation`, and expose fill settlement fields in observation.

## F-10 — Critical — no fixed-seed fill evidence and no profitable order-driven year

- **Evidence:** `src/farmbench/runner/scripted.ts` has no `place_limit_order` call and sells via `sell_spot` (`:587-603`). `docs/reference/scripted-year-baseline.json:14-45` shows seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, `harvestedCropLots:1`, with no fill field. `scripts/check-reference-year.ts` enforces no profitability floor ([[lat.md/validity-evidence]]).
- **Effect:** the persona's strategy has no scorable driver and no success criterion; even after wiring, the shared calibration gap would leave NAV negative. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** add an order-driven driver/scenario publishing its score band, assert a non-zero fill count and cash delta in the reference artifact, and enforce a published profitability floor once economics are calibrated.

## F-11 — Info (verified working, no fix required)

- `place_limit_order` is exposed and honestly self-described (`tools/registry/markets.ts:761-789`; `docs/reference/tools/markets-12.json`), with fallback args `priceCents`/`expiresDay` (`tools/input-schema-fallbacks.ts:11-13`), dispatched through `createSession`/`invokeTool` (`runner/dispatcher.ts:360,803,881`).
- Live catalog base-price seeding: `engine/scenario.ts:331-339,425` → `engine/markets.ts:192-223`; catalog values differ from code literals and do override them.
- Nightly deterministic price closes: `engine/market-system.ts:135-141`, `engine/markets.ts:253-322`, seeded on the `'markets'` stream ([[lat.md/simulation#Simulation core#Determinism]]).
- Real spot settlement: caller-price rejection (`markets.ts:185-194`), engine quote (`market-system.ts:819-833`), grade/quality/reputation pricing (`market-sale-paths.ts:109-190`), cash ledger + inventory reduction (`markets.ts:376-502`), buyer standing (`reputation.ts:154-161`), and collectible receivables (`marketing-contracts.ts:81-129`).
- Four-phase/365-day clock (1460 ticks; `engine/clock.ts#PHASE_WINDOWS`, `core/calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring ([[lat.md/scoring]]).

## F-12 — Info (probe limitation) — seed-1 probe aborted before a score

- **Evidence:** one attempt at `bun run farmbench run --driver scripted_farm_year --seed 1` (resolved to `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed "1"`) printed `{"timestamp":"...","level":"info","message":"run started","tool":"scripted_farm_year"}` then `Canonical JSON does not allow values of type undefined` and exited code 1. It did **not** reproduce the brief's expected `EIO reading ".../src/farmbench/core/rng.ts"` on this attempt, and produced no score, NAV, fill or dispatcher payload. The throw site is `src/farmbench/core/canonical.ts:89-92`.
- **Effect:** no runtime-confirmed fill or provenance observation is available; findings rest on source-verified caller chains and committed artifacts, and runtime unreproducibility is itself a evidence gap. [[lat.md/validity#Validity#Publication gates]]
- **Fix:** treat the canonicalization abort as a separate driver-runtime gate; once the flaky environment stabilizes, re-run the seed-1 probe and confirm F-01/F-02/F-10 against a completed year rather than source alone. Do not claim a probe result that was not observed.

## Recommended fix order

1. **F-01, F-02** — implement (or honestly retire) the order path: a fill consumer that evaluates resting orders against the nightly close and settles through `sellSpotLot`; without this nothing else in the persona's loop can matter.
2. **F-07, F-09** — make the order reject caller prices, use the engine quote, and post real cash/receivables, grade and buyer standing on fill.
3. **F-03, F-04, F-05, F-06** — give base prices a single sourced catalog channel; add source/provisional rows and project provenance into `MarketState`, `get_market_prices` and observation.
4. **F-08** — advertise orders, resting state and price sources through `buildObservation` and `visibleProfitOpportunities`, and reconcile the opportunity cap with docs.
5. **F-10** — add an order-driven fixed-seed driver and fill reconciliation; enforce a profitability floor after external calibration.
6. **F-12** — resolve the seed-1 canonicalization abort and re-run the probe to replace source-only evidence with a completed-year observation.
