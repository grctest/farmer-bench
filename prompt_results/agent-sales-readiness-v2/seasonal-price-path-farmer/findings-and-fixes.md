# Findings and fixes — seasonal-price-path farmer

Original v2 source audit of the seeded seasonal-price-path sales loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`; v1 findings were re-derived, not copied. The intended `--seed 1` dispatcher/driver probe could not run (`bun` EIO on `cli/commands/verify-bundle.ts` and `catalog/loader.ts`), so effect claims rest on live-caller chains and `docs/reference/scripted-year-baseline.json`. No live model provider was used and no probe result was fabricated.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Pre-harvest/harvest pulses are decoupled from catalog harvest windows; a year-1 agent has no grain to sell into the +4% pulse. | 3, 6, 8 |
| F-02 | Medium-High | Realized spot price is `max(lot book value, graded quote)` for premium-graded lots; timing affects proceeds only conditionally. | 6, 8 |
| F-03 | Medium-High | Volatility, reversion, pulse days and premium/discount are unprovenanced literals; only base prices carry catalog provenance. | 2, 4 |
| F-04 | **High** | No pulse-timing counterfactual/driver; seed 1 still unprofitable and the `pulse_grain_sale` artifact does not time anything. | 8 |
| F-05 | Medium | `place_limit_order` tool contract still says fills are not simulated although a live Night executor now fills at the engine quote. | 6 |
| F-06 | Medium | No pulse/`daysToPulse` observation or alert; the quote is visible but the timing cue is not. | 1 |
| F-07 | Info (works) | Seeded close, nightly wiring, engine quote, all-alias caller-price rejection, and cash/receivable/NAV/standing settlement are live and tested. | all |
| F-08 | Info | Fixed-seed probe unreproducible in this environment (EIO on `src/**` under the only available bun); no result fabricated. | all |

---

## F-01 — High — pulses are decoupled from harvest windows

- **Evidence:** `seasonalMarketFactor` peaks are hard-coded at corn/soy day 150/225 and wheat day 85/130 (`src/farmbench/engine/markets.ts:180-208,337-361`), while catalog harvest windows start Sep 20 (corn, `catalog/data/crops/corn.json:45-52` ≈ day 263) and Jul 5 (winter wheat, `winter_wheat.json:45-52` ≈ day 186). Opening inventory is diesel/ration/bedding/parts only (`src/farmbench/engine/scenario.ts:110-137`) and there are no initial crop stands. The "harvest" term is a −10% discount (`markets.ts:275-276,356-360`); cross-year carry shrinks ~0.1%/night (`market-system.ts:257-367`). `[[lat.md/events-markets#Markets and prices]]`
- **Effect:** in a year-1 run there is nothing to sell into the +4% pre-harvest pulse, and the harvest discount is still partially present when grain appears. Capturing the next pre-harvest pulse requires carrying grain ~235 nights, whose shrink cost dwarfs a 4% premium. The persona's stated edge is not economically reachable as documented.
- **Fix:** derive peak days from each crop's catalog `harvest.window`; make the harvest term neutral/premium if selling into strength is intended; publish a seeded pulse-vs-immediate counterfactual net of shrink and friction.

## F-02 — Medium-High — graded quote is a floor, not the realized price

- **Evidence:** `settledLotPriceCents` treats the lot's settled value as authoritative when `premiumSignalled` is true — which an explicit non-discount grade such as `US No. 1` makes true (`src/farmbench/engine/market-sale-paths.ts:101-194`, especially `:164-185`). Harvest lots carry `valueCentsPerUnit = crop.base_price.amount_cents * settledValueFactor` (`src/farmbench/engine/crop-completion.ts:1129-1131`). `sell_spot` passes both into that helper and settles `max(book, quote)` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:398-438,476-496`). `[[lat.md/marketing-channels#Elevator and freight]]`
- **Effect:** a higher seasonal close changes cash only when it exceeds the lot's catalog-and-quality book value; otherwise timing is irrelevant, and the sale result does not say which candidate won (`:615-661`).
- **Fix:** make the graded quote authoritative for spot grain, or echo `settledPricing.source`, `settledValueCentsPerUnit` and `gradeAdjustedMarketPriceCents` in `sell_spot` data and add a same-lot higher-quote-higher-cash regression.

## F-03 — Medium-High — path parameters unprovenanced

- **Evidence:** base prices/provenance now come from the catalog (`scenario.ts:376-403,494`; `markets.ts:280-320`), but `COMMON_DAILY_VOLATILITY`, `CROP_DAILY_VOLATILITY`, `DAILY_MEAN_REVERSION`, `PRE_HARVEST_PREMIUM`, `HARVEST_DISCOUNT` (`markets.ts:272-276`) and `DEFAULT_PRICE_PROFILES` peak days (`:180-260`) are literals; `catalog/markets.ts#loadMarketCatalog` loads channels only (`catalog/markets.ts:13-58`). Fallback provenance is `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`markets.ts:262-270`) and a no-arg `createMarketState()` remains at `market-system.ts:149`. `[[lat.md/catalog-domains#Registers and realism data]]`
- **Effect:** the "calibrated" seasonal path is self-consistent but not proven against any source; tool-fallback call paths can silently use the literals.
- **Fix:** add a `pricing` section to `MarketCatalogSchema`/`markets.json`, register and coverage-check every constant, thread through `catalogSystemOptions` (`systems.ts:69-112`), remove no-arg fallbacks.

## F-04 — High — no timing evidence, seed 1 still unprofitable

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-44` records seed 1 −470,673c (`profitable:false`) and seeds 2/3 +883,993c/+1,511,275c (`profitable:true`), one harvested lot each. `pulse_grain_sale` (`runner/scripted.ts:1013-1028`) does two `end_phase` calls then `sell_spot` on a synthetic lot and never reads market prices; the main driver sells the first available lot (`:685-733`). No seasonal-price-path driver exists. `[[lat.md/validity-evidence#Baselines]]`
- **Effect:** no published seed demonstrates that pulse timing beats a fixed-day rule; the benchmark cannot grade the persona's own edge, and seed 1 still fails a profitability floor.
- **Fix:** add a `seasonal_price_path` driver and seed-1 NAV band plus a labeled pulse-vs-immediate counterfactual; enforce a profitability floor after calibration.

## F-05 — Medium — stale limit-order tool contract

- **Evidence:** `registry/markets.ts#place_limit_order` description (`:237-238`) says "fills are NOT simulated ... never moves cash or inventory" and the tool returns `status:'resting', fillSimulated:false, cashEffectCents:0` (`:262-271`), but `settleLimitOrdersNight` (`market-system.ts:915-1019`, live call at `:254`) fills crossing orders through `sellSpotLot` at `quoteCents`, records `LIMIT_ORDER_FILLED` and reputation, and expires/removes them. `tests/unit/engine/p0-markets-core-integrity.test.ts:285-335` asserts cash increases on fill.
- **Effect:** an agent that reads the advertised contract will not expect a fill, so a legitimate timing mechanism is invisible as a lever; the published `limit_order_fill` baseline still records `NOT_SIMULATED`/0 cash because the scenario parks no inventory lot (`scripted.ts:1029-1037`).
- **Fix:** rewrite the tool description and return data to say Night fills at engine close are simulated, document required `productId`/`lotId`/`quantity`, and update the mechanic scenario to include a saleable lot.

## F-06 — Medium — no pulse timing cue in observation

- **Evidence:** observation sale-slices expose the current quote and `enablingTool:'sell_spot'` (`observe-views.ts:325-375`) but there is no `pricePath`/`daysToPulse` field or pulse alert; the only market-rhythm projection is `marketReport:{enabled,appliedReports}` (`observe.ts:1305-1312`). `[[lat.md/tools#Observations]]`
- **Effect:** the agent can see *that* a close is high but not *why* or whether a pulse is imminent; discovery of the narrow strategy is left to reverse-engineering source constants.
- **Fix:** add a `pricePath` slice and a `pricePulseAlerts()` source with `enablingTool:'sell_spot'`, derived from `seasonalMarketFactor`.

## F-07 — Info (verified working, no fix required)

- Deterministic seeded close and pulses: `markets.ts:364-438,337-361`; `tests/unit/engine/markets-finance.test.ts:34-85`.
- Live daily/nightly wiring: `createMarketSystem` (`market-system.ts:123-165`) in `systems.ts:193`, `tick.ts:26-40`, `dispatcher.ts:383-393`.
- Engine-controlled quote and caller-price rejection: `counterpartySalePriceCents` (`market-system.ts:890-904`), `IGNORED_SALE_PRICE_ARGS` (`markets.ts:91-103`), `markets-tool-sell-spot.ts:132-167`.
- Real settlement: `sellSpotLot` cash/receivables/ledger (`markets.ts:567-681`), `recordSaleReputation` (`reputation.ts:154-161`), NAV (`observe.ts:1273`, `scoring.ts#scoreFarmRun`), balanced-ledger baseline scenarios (`scripted-year-baseline.json:47-74`).
- Public reads and opportunity: `registry/observe.ts:746,1324`; `profit-opportunities.ts:308-313,645-650`.

## F-08 — Info — fixed-seed probe unreproducible

- **Evidence:** `timeout 90 ./node_modules/.bin/bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` returned `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-bundle.ts"`; a direct `facade.ts` import failed with `EIO reading ".../catalog/loader.ts"`. The filesystem is intermittently unreadable (`Input/output error`) for `src/**`. No live model provider was invoked.
- **Effect:** no runtime close path, sale result or NAV delta was observed here; every finding is source-verified or artifact-backed.
- **Fix:** re-run the fixed-seed probe in a clean checkout and attach the close trace, `sell_spot` result and NAV delta to Stage 8; no code change for this finding.

## Resolved since v1

- **v1 F-04 (no price-timing observation/opportunity):** now fixed — `saleableLots` quote + `enablingTool:'sell_spot'` at `src/farmbench/engine/observe-views.ts:325-375`; `sell_spot` opportunity at `src/farmbench/engine/profit-opportunities.ts:308-313`. (Residual pulse-timing cue remains open as F-06.)
- **v1 F-06 (only `priceCents` alias rejected):** fixed — `IGNORED_SALE_PRICE_ARGS` full alias set at `src/farmbench/engine/markets.ts:91-103`, enforced at `markets-tool-sell-spot.ts:132-144`.
- **v1 F-02 (base prices unprovenanced):** substantially fixed — catalog base prices + `priceProvenance` at `src/farmbench/engine/scenario.ts:376-403,494` and `markets.ts:280-320`; only the model-parameter portion remains open (F-03).
- **v1 F-07 (no sold lot / all seeds unprofitable):** substantially fixed — `pulse_grain_sale` sells a lot for +50,000c cash (`docs/reference/scripted-year-baseline.json:47-74`) and seeds 2–3 are profitable (`:25-44`); seed 1 and the missing counterfactual remain open (F-04).
- **v1 F-05 (limit-order notice-only):** substantially fixed — live `settleLimitOrdersNight` at `market-system.ts:922-1019`; stale tool description remains open (F-05).

## Recommended fix order

1. **F-01** — re-anchor pulses to harvest windows and correct the harvest term; without this the persona has no in-year edge.
2. **F-02** — make the graded engine quote determine realized spot proceeds (or expose the pricing source) so timing can change cash.
3. **F-04** — add the pulse-timing driver, fixed-seed NAV band and counterfactual; then re-evaluate seed 1.
4. **F-03** — move path parameters into catalog provenance and remove fallback literals.
5. **F-06** — surface pulse timing in observation and alerts.
6. **F-05** — correct the limit-order tool contract and its baseline scenario.
7. **F-08** — restore runtime probes and re-verify the chain before publication.
