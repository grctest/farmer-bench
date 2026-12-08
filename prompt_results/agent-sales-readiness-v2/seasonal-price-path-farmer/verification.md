# Verification — seasonal-price-path farmer

## Fixed evidence setup

- Seed: `42`
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (harness not run; no model provider; no lat CLI)

## What was verified (source-verified)

- `markets.ts:414-454` `createMarketState` builds profiles, prices, provenance.
- `markets.ts:471-495` `seasonalMarketFactor` Gaussian pulses, 4%/10%, 45/36 width.
- `markets.ts:498-572` `stepMarketPrices` deterministic, evening-only,
  idempotent, mean-reverting (0.12), writes `pricesCents`/`basePricesCents`/`lastClose`.
- `markets.ts:575-601` `marketPrice` / `marketPriceForLot` / `marketLotUnitMatches`.
- `markets.ts:232-238`, `285-394`, `406-410` literal tables/constants.
- `markets.ts:942-949` 2× anti-mint cap and sample-grade settlement.
- `market-system.ts:305-864` `createMarketSystem`, `stepMarketPrices` caller.
- `market-system.ts:1548-1717` Night limit-order executor at engine quote.
- `systems.ts:207` market system registered; `scenario.ts:776` opening market.
- `observe.ts:884-897` `get_market_prices`.
- `markets-tool-sell-spot.ts:247-259`, `266-270`, `745-749` rejection + settlement.

## What could not be verified

- Actual seed-42 realised prices and cash proceeds (no runtime probe).
- Whether a sale in the same evening phase observes the just-stepped close
  (tick/system ordering not traced to a run).

## Queries used

- `rg "createMarketState\\(" src/farmbench`
- `rg "advanceMarketRhythmNight|enableMarketRhythm|cashBidCents|weightClassAdvice|marketRhythmAlerts" src`
- `rg "createMarketSystem|createFinanceSystem|createEventSystem|systems.push" src/farmbench/engine/systems.ts`
- `rg "marketBasePrices|marketBasePriceProvenance" src/farmbench/engine/scenario.ts`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source (no runtime probe):

- `markets.ts:232-238` (`BASE_PRICES_CENTS`), `:285-394` (`DEFAULT_PRICE_PROFILES`), `:406-410`
  (volatility/mean-reversion/pulse constants), `:471-495` (`seasonalMarketFactor`), `:498-572`
  (`stepMarketPrices`), `:586-593` (`marketPriceForLot`), `:763-781` (`spotQuoteForLot`).
- `market-system.ts:341-347` (step caller), `:1321-1342` (`counterpartySalePriceCents`),
  `:1548-1717` (Night limit fills at the engine quote).
- `scenario.ts:638-665`, `:776`; `systems.ts:207`; `observe.ts:884-897`;
  `markets-tool-sell-spot.ts:247-259`, `:266-270`, `:745-749`; `market-sale-paths.ts:283-304`.
- All four original findings reproduced. One new finding: the booked-unit check exists only in
  `marketPriceForLot`, not in the settlement quote path.
- Could not verify: the realized seed-42 price path and cash proceeds; whether a same-evening sale
  observes the just-stepped close. Runtime not re-probed.

Queries used: `grep` for `marketPriceForLot`, `marketLotUnitMatches`, `BASE_PRICES_CENTS`,
`bushelOnlyLotBlock`, `lienSaleGuard`; direct reads of the files above.

Evidence-class summary: source-verified 5 findings (4 confirmed, 1 new); runtime-probed 0;
committed-artifact 0; historical 0.
