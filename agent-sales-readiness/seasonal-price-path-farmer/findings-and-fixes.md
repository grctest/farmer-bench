# Findings and fixes — seasonal-price-path farmer

Severity-ranked findings from a source-verified audit of the seeded seasonal-price-path sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Seasonal peak days precede catalog harvest windows; pre-harvest premium unreachable in-year and cross-season carry shrink (~21–25%) dwarfs the +4% pulse. | 3, 6, 8 |
| F-02 | Medium-High | Base-price/volatility/pulse/reversion constants hard-coded and absent from both provenance registers; market catalog owns channels only. | 2, 4 |
| F-03 | Medium-High | Realized spot price is lot book value when above the graded quote; timing affects proceeds only conditionally. | 6, 8 |
| F-04 | Medium | No price-timing alert and no `sell_spot` profit opportunity in `buildObservation`/`PROFIT_OPPORTUNITIES`. | 1, 6 |
| F-05 | Medium | `place_limit_order` is notice-only (`fillSimulated:false`, `cashEffectCents:0`); plain forwards lock catalog price, not the path. | 6 |
| F-06 | Low | `sell_spot` rejects only the exact `priceCents` alias; other price aliases silently ignored (safe but inconsistent). | 7 |
| F-07 | **High** | No pulse-timing driver/artifact; scripted driver sells first lot; all fixed seeds unprofitable and only one lot settles. | 8 |
| F-08 | Info (works) | Seeded path, evening close, mean reversion, pulses, nightly wiring, engine quote, caller-price rejection, and cash/receivables/NAV/standing settlement are live and tested. | all |
| F-09 | Info | Fixed-seed probe unrun: `EIO reading .../src/farmbench/cli.ts` on every available bun binary. | all |

---

## F-01 — High — seasonal pulses are decoupled from harvest windows and carry economics

- **Evidence:** `seasonalMarketFactor` hard-codes corn peaks at days 150/225 and wheat at 85/130 (`src/farmbench/engine/markets.ts#seasonalMarketFactor:226-250`, profiles `:116-182`), with `PRE_HARVEST_PREMIUM = 0.04` and `HARVEST_DISCOUNT = 0.1` (`:184-188`). Corn's catalog harvest window is Sep 20–Nov 10 ≈ days 263–314 (`src/farmbench/catalog/data/crops/corn.json:45-52`); winter wheat is Jul 5–20 ≈ days 186–201 (`src/farmbench/catalog/data/crops/winter_wheat.json:45-52`). Opening inventory has no grain (`src/farmbench/engine/scenario.ts#INVENTORY:82-109`). Nightly standard shrink is 0.1% (`src/farmbench/engine/market-system.ts:231-280`; `src/farmbench/engine/storage-logistics.ts#grainQualityDecayBu:280-300`), i.e. ~21–25% over the ~235 nights from harvest to the next day-150 peak.
- **Effect:** in a year-1 run the agent has nothing to sell into the +4% pre-harvest pulse, and the −10% "harvest" discount has faded to ~0.94 (corn day 263) or ~0.97–0.99 (wheat harvest) by the time grain exists. Capturing the next pre-harvest premium requires cross-season storage whose shrink cost is ~5–6× the pulse. The persona's entire edge is therefore not economically reachable. [[lat.md/events-markets#Markets and risks#Markets and prices]]
- **Fix:** re-anchor pulse days to each crop's catalog harvest window and register the offsets; make the harvest pulse a premium or neutral basis if "sell into the strongest close" is the intent; rebalance sealed-bin carry so an in-season pulse can pay; add a fixed-seed pulse-vs-immediate counterfactual proving a net-cash gain.

## F-02 — Medium-High — price path constants are hard-coded and unprovenanced

- **Evidence:** `BASE_PRICES_CENTS` (`markets.ts:108-114`), `DEFAULT_PRICE_PROFILES` peak days (`:116-182`) and `COMMON_DAILY_VOLATILITY`/`CROP_DAILY_VOLATILITY`/`DAILY_MEAN_REVERSION`/`PRE_HARVEST_PREMIUM`/`HARVEST_DISCOUNT` (`:184-188`) are private constants. Neither `PROVISIONAL_REGISTER` (`src/farmbench/catalog/provisional.ts:52-836`) nor `SOURCE_REGISTER` records them; `assertProvisionalCoverage` (`:899-910`) only checks caller-supplied ids. `MarketCatalogSchema` has only `schema_version` + `channels` (`src/farmbench/catalog/schemas.ts#MarketCatalogSchema:385-391`), and `markets.json` has no price/volatility fields. No-argument `createMarketState()` fallbacks exist at `market-system.ts:129`, `financial-lifecycle.ts:77,150`, `programs.ts:1052`, `tools/registry/markets.ts:1193,1302`, `tools/registry/observe.ts:751,1328`. Only `scenario.ts:328-336,422` passes catalog prices. [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]
- **Effect:** base prices have a catalog lineage in normal runs, but volatility, pulse shape and reversion are unregistered model numbers. The unit test's "catalog bands" are the same hard-coded 500c/1200c values (`tests/unit/engine/markets-finance.test.ts:55-85`), so the path is self-consistent but not proven calibrated; tool fallbacks can silently revert to it.
- **Fix:** add a `pricing` section to `MarketCatalogSchema`/`markets.json`; register and coverage-check every market constant; thread catalog pricing through `catalogSystemOptions`/`createStandardSystems` (`src/farmbench/engine/systems.ts:66-84,140-176`) into `createMarketState`; remove the no-argument fallbacks.

## F-03 — Medium-High — the engine quote is a floor, not the realized sale price

- **Evidence:** `settledLotPriceCents` treats lot settled value as authoritative and applies the graded market quote as a floor/fallback (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:101-192`, premium logic `:152-184`). Harvest lots carry `valueCentsPerUnit = crop.base_price.amount_cents * settledValueFactor` (`src/farmbench/engine/crop-completion.ts:1016-1053`), and a non-discounted grade such as `US No. 1` sets `premiumSignalled` (grade discount 0 at `market-sale-paths.ts:22-37,162-169`), yielding `max(bookValue, quote)`.
- **Effect:** a higher seasonal close only raises proceeds when it exceeds the lot's catalog-and-quality book value; otherwise the sale pays book value and timing is irrelevant. The agent cannot tell from `sell_spot` data whether timing mattered. [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- **Fix:** make the graded engine quote authoritative for spot grain sales, or echo `settledPricing.source` and both candidate prices in `sell_spot` data so the agent can reason about timing; verify with a fixed-seed test that a higher quote increases revenue for the same lot.

## F-04 — Medium — no observation or opportunity lever for price timing

- **Evidence:** `Observation` has no price-path slice; only the opt-in `marketReport` from `market-rhythm` (`src/farmbench/engine/observe.ts#Observation:443-535`, `:525-528`). The alert assembly at `:936-973` includes `marketRhythmAlerts` but no seasonality/timing source. `PROFIT_OPPORTUNITIES` has no `sell_spot` entry (`src/farmbench/engine/profit-opportunities.ts:16`), so `Observation.opportunities` (`:1215-1222`) never names it. The prompt does name the tool (`src/farmbench/providers/prompt.ts:88-129`; test `tests/unit/engine/p2-observation-market-paths.test.ts:300-317`).
- **Effect:** the agent can read raw prices via `get_market_prices`/`get_market_offers` (`tools/registry/observe.ts:740-754,1318-1372`) but receives no prompt-level signal that a pulse is live or that a sale is the lever, lowering the chance a model discovers the narrow strategy.
- **Fix:** add `pricePath`/`daysToPulse` to `Observation`, a `pricePulseAlerts()` source with `enablingTool: 'sell_spot'`, and a `spot_timing` profit opportunity.

## F-05 — Medium — the timing-shaped tool is notice-only and forwards are path-inert

- **Evidence:** `place_limit_order` stores a schedule row and returns `status:'resting', fillSimulated:false, cashEffectCents:0` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries:760-789`). Plain forward settlement uses the price locked at signing from `crop.base_price.amount_cents` (`tools/registry/markets.ts:886-920`; `src/farmbench/engine/marketing-contracts.ts:676-683`); only HTA/basis/min-price use delivery-day spot (`:667-683`).
- **Effect:** an agent attempting to "time" via a limit order spends rounds with no cash/inventory effect, and a plain forward hedge does not participate in the seasonal path. These are notice-only/advisory paths that must not be mistaken for the functional `sell_spot` path. [[lat.md/validity#Validity#Publication gates]]
- **Fix:** simulate bounded limit-order fills at the evening close or rename/gate the tool; document that only spot and HTA/basis/min-price float with the path; add a probe asserting no cash effect from `place_limit_order`.

## F-06 — Low — caller-price rejection covers one alias only

- **Evidence:** `sell_spot` rejects only `input['priceCents'] !== undefined` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries:185-194`); price is then assigned solely from `counterpartySalePriceCents` or catalog fallback (`:200-217`). The broader price-like alias set exists as `FINISHED_GOOD_PRICE_ARGS` (`:80-88`) and is honoured as `ignoredArgs` only in `sell_product` (`:1063-1076`). `sign_marketing_contract` rejects both `price` and `priceCents` (`:860-878`).
- **Effect:** no caller mark can reach settlement (safe), but a forged `price`/`price_cents` returns `OK` rather than a domain rejection, which is an inconsistent contract for an agent probing which arguments matter.
- **Fix:** reject the full alias set in `sell_spot` with an `ignoredArgs` payload; add the fixed-seed forgery probe from [stage 7](stage-7-caller-price-rejection.md).

## F-07 — High — no pulse-timing evidence; fixed seeds are unprofitable

- **Evidence:** `scripted_farm_year` sells the first available harvested lot (`src/farmbench/runner/scripted.ts#findSaleLot:554-561`, `sell_spot` at `:586-603`) and never reads `get_market_prices`. `docs/reference/scripted-year-baseline.json:14-45` records profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable:false` for seeds 1/2/3, `harvestedCropLots: 1`. No seasonal-price-path driver, scenario or counterfactual exists in `src/farmbench/runner` or `docs/reference`. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Effect:** the narrow tech tree is not demonstrated end-to-end. Even with F-01/F-03 fixed, there is no published seed showing that pulse timing moves NAV above the fixed-day rule; the benchmark cannot score the persona.
- **Fix:** add a `seasonal_price_path` driver and reference artifact with a seed-1 NAV band; enforce a profitability floor in `scripts/check-reference-year.ts` and `src/farmbench/validity/gates.ts#evaluateValidityGates` only after economics are recalibrated. [[lat.md/validity#Validity#Publication gates]]

## F-08 — Info (verified working, no fix required)

- Seeded deterministic path: `stepMarketPrices` (`src/farmbench/engine/markets.ts:253-322`) with hash-addressed `normal` draws (`src/farmbench/core/rng.ts#normal:216-235`); tests at `tests/unit/engine/markets-finance.test.ts:34-85`.
- Pulses reach the close: `seasonalMarketFactor` (`:226-250`) applied at `:309-311`, pulse ordering tested at `:46-53`.
- Live nightly wiring: `createMarketSystem` (`market-system.ts:102-157`) in `CANONICAL_SYSTEM_ORDER` (`tick.ts:18-36`) and `standardSystemNames`/`createStandardSystems` (`systems.ts:119-138,140-176`), assembled by the dispatcher (`dispatcher.ts:414`).
- Engine-controlled quote and caller-price rejection: `counterpartySalePriceCents` (`market-system.ts:819-833`), `sell_spot` (`tools/registry/markets.ts:156-217`), prompt rule (`providers/prompt.ts:88-99`).
- Real settlement: `sellSpotLot` cash/receivables/ledger postings (`markets.ts:376-502`), receivables collection (`market-system.ts:642-702`), buyer standing (`reputation.ts#recordSaleReputation:154`; `market-system.ts#applyDeliveryWindowMisses:568-635`), NAV (`observe.ts:1243-1245`), ledger-balance test (`markets-finance.test.ts:87-109`).
- Observation reads: `get_market_prices` and `get_market_offers` (`tools/registry/observe.ts:740-754,1318-1372`).

## F-09 — Info — fixed-seed probe unrun (environment EIO)

- **Evidence:** `timeout 90 /workspace/.tools/bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` returned `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli.ts"` (Bun v1.4.4). `node_modules/.bin/bun` and many `src/**` files exhibit the same fault; `/home/opencode/bun` is present but shares it. No live model provider was invoked.
- **Effect:** no runtime observation is claimed; all findings are source-verified or drawn from committed artifacts. The two `input-schema-fallbacks.*` files were likewise unreadable, so no claim is made about their exact key set.
- **Fix:** repair the filesystem/EIO fault (or run in a clean checkout), then execute the fixed-seed probe and the forgery/counterfactual probes listed in F-02, F-06 and F-07 before publishing any readiness verdict that depends on runtime results.

## Recommended fix order

1. **F-01** — re-anchor pulses to harvest windows and make cross-season carryible; without this the persona has no in-season edge.
2. **F-03** — make the graded engine quote determine realized spot proceeds (or expose why it does not), so timing can actually change cash.
3. **F-07** — add the `seasonal_price_path` driver, fixed-seed artifact and pulse-vs-immediate counterfactual; verify NAV movement.
4. **F-02** — move price/volatility/pulse parameters into catalog provenance and remove no-argument `createMarketState()` fallbacks.
5. **F-04** — surface pulse timing in observation and as a `sell_spot` opportunity so an agent can discover the strategy.
6. **F-05, F-06** — harden/relabel notice-only and alias-handling paths so the functional sale route is unambiguous.
7. **F-09** — restore runtime probes and re-run all fixed-seed checks before any publish decision.
