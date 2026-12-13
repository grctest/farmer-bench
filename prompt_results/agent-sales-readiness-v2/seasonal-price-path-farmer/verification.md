# Verification - seasonal-price-path farmer

## Fixed evidence setup

- Seed: `42` (the prompt suggests `--seed 1`; `42` is used consistently across this batch)
- Ruleset: `realism_v1` (the only ruleset)
- Opening scenario: canonical standard opening
- Horizon: 365 days / 1,460 ticks
- Runtime: **not re-probed** - no dispatcher probe, model provider or test suite was run.

## Verified (source-verified)

- `get_market_prices` forwards the persisted `MarketState` (closes, profiles, last close, bounded history, provenance) - `observe.ts:886-895`.
- `stepMarketPrices` is evening-only, idempotent per day, seeded through the stateless `markets` stream, mean-reverting at 0.12, and persists `pricesCents`/`basePricesCents`/`lastClose` - `markets.ts:574-648`.
- `seasonalMarketFactor` applies a +4% 45-day pre-harvest pulse and a -10% 36-day harvest pulse on circular day distance, and both reach the close target - `markets.ts:547-571,617-640`.
- `createMarketState` folds catalog base prices and provenance over literal profiles - `markets.ts:490-530`; `scenario.ts:638-665`.
- `createMarketSystem` steps prices on every evening close and is in the canonical system set - `market-system.ts:444,472-478,519-526`; `systems.ts`; `tick.ts#CANONICAL_SYSTEM_ORDER`.
- The spot tool rejects caller price arguments (`CALLER_PRICING_IGNORED`) and `sellSpotLot` settles at the engine quote unless the price is state-derived and the grade is not sample - `markets-tool-sell-spot.ts:249-260`; `markets.ts:1015-1038`.
- The markets catalog is live for channels/processors, not dead data - `catalog/markets.ts:13-19` and its tool consumers.
- Seasonal parameters and volatility are literals outside the provenance registers - F01-1.
- `spotQuoteForLot` does not fail closed on booked-unit mismatch, and `marketPriceUnit` does not carry root-crop catalog units - NEW-01/F01-5.
- `marketPriceForLot` returns a bare 0 on mismatch - F01-4.
- F01-2 is resolved: `BASE_PRICES_CENTS` is derived from `DEFAULT_PRICE_PROFILES` (`markets.ts:464-470`).

## Not verified

- Realized seed-42 prices, sale proceeds and cash/NAV effect over 365 days (no run executed).
- Whether the agent's observed close and the settled close agree in a live dispatcher session (traced in source, not executed).

## Queries used

- grep tool: `seasonalMarketFactor|stepMarketPrices|createMarketState|marketPrice|BASE_PRICES_CENTS|DEFAULT_PRICE_PROFILES` in `markets.ts`.
- grep: `stepMarketPrices` in `market-system.ts`; `get_market_prices` in `observe.ts`; `catalog?.markets` across `src/farmbench`; `recordMarketClose|closeHistory`; `spotQuoteForLot`; `bushelOnlyLotBlock`; `settledLotPriceCents`.
- Direct reads: `markets.ts` (300-679, 760-935, 1015-1038), `market-system.ts` (430-535), `catalog/markets.ts`, `scenario.ts` (630-680, 760-790), `observe.ts` (886-895), `markets-tool-sell-spot.ts` (230-290, 380-420, 730-760), `market-sale-paths.ts` (283-304, 474+).

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none relied upon (the reference year is unprofitable and not evidence for this lens).
- runtime-probed: none.
- historical: the prior run's finding ids were read and every disposition was re-derived from current source (F01-1/F01-3/F01-4/NEW-01 confirmed, F01-2 resolved, F01-5 new).

## Environment limitations

None encountered: the workspace mount was readable throughout (no EIO).

## Verdict

Technical support: **Partially functional**. Economic result: **Not verifiable** from source alone.
