# Verification — oilseed-sunflower-buyer farmer

## Fixed evidence setup

- Seed: 42 (shared audit brief). The prompt's example was `--seed 1`.
- Ruleset: current. Opening scenario: "standard diversified farm". Horizon: 365 days.
- **No dispatcher probe was run**; runtime behaviour is marked **not re-probed**. The audit brief forbids running the harness, a live provider, or the lat CLI in this environment.

## What was verified (source-verified)

- `sunflower.json` base price 25¢ `lb`, 2200 lb/ac ceiling (src/farmbench/catalog/data/crops/sunflower.json:59-68).
- Grain-handling oilseed profile, test-weight band 28–32 lb/bu (src/farmbench/catalog/data/grain-handling.json:226-245).
- `oilseedLbPerBushel` reads the catalog band midpoint (src/farmbench/engine/crop-quality.ts:2552-2561).
- `marketPriceUnit` returns `bu` for sunflower (src/farmbench/engine/markets.ts:266-278); catalog price seeded verbatim (src/farmbench/engine/scenario.ts:638-645).
- lb→bu conversion in direct channels (src/farmbench/tools/registry/market-channels.ts:1064-1073); no conversion on the elevator branch.
- Harvest keeps the pound lot and per-pound value basis (src/farmbench/engine/crop-completion-harvest.ts:420-460, 790-856, 1298-1360).
- Unit/ornamental leakage guards (src/farmbench/tools/registry/market-channels.ts:574-612; src/farmbench/engine/market-sale-paths.ts:283-304; src/farmbench/engine/flower-contract.ts:67-69).
- Caller-price aliases ignored (src/farmbench/engine/markets.ts:156-168, 942-949; src/farmbench/tools/input-schema-fallbacks.ts:333).

## What could not be verified

- Exact cash/NAV delta of a 365-day run (no probe).
- Whether any runner-level path re-seeds or normalizes the sunflower market unit after day 1 (would require executing or exhaustive read of market-system.ts).

## Queries used

- `oilseedLbPerBushel|RMA_CROP_PROFILES|DEFAULT_PRICE_PROFILES|BASE_PRICES_CENTS|IGNORED_SALE_PRICE_ARGS|settledLotPriceCents|qualityAdjustedPriceCents|channelSaleUnit|directSalePriceCents|directCapacityRemaining|isFlowerCropId|oil_crush`
- `sunflower` in `markets.json`, `grain-handling.json`
- `createMarketState(`, `marketBasePrices`, `enterpriseUse`

Note: the environment's directory-wide grep returned incomplete results for some patterns; claims resting on "zero callers" were therefore re-checked by direct file reads rather than grep alone.

## Evidence-class summary

- source-verified: all material claims above.
- source-derived arithmetic (not probed): the ~30× price asymmetry.
- runtime-probed: none.
- historical / committed-artifact: none relied upon.

## Enhancement pass

Re-verified against current source on the same fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days). No runtime probe was run (not authorized; runtime not re-probed).

- **Re-verified:** `marketPriceUnit('sunflower') === 'bu'` (`engine/markets.ts:266-278`); catalog 25¢/lb seeded verbatim (`engine/scenario.ts:638-645` -> `markets.ts:414-442`); lb direct channels divide by the 28-32 lb/bu midpoint (`tools/registry/market-channels.ts:1064-1073`, `engine/crop-quality.ts:2552-2561`); `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents = 2000` (`markets.ts:318-322`) vs RMA 750¢/bu (`calibrated-finance.ts:179-191`); florist/`sunflower_flowers`/`oil_crush` wiring (`catalog/data/markets/markets.json:100-149`, `engine/flower-contract.ts:46-69`).
- **Corrected in place:** stage-3 and stage-8 claimed the spot path "does not convert"; `sell_spot` does convert through `catalogUnitPrice × quote / rawQuote` (`markets-tool-sell-spot.ts:438-453`). The outcome (~25¢/lb) is unchanged; the cited symbol was wrong.
- **Invalidated:** F65-3 - `spot_elevator` is `channel_type: elevator` and is rejected by `sell_direct` (`market-channels.ts:472-484`); the spot path never reads `unit_by_crop`.
- **Could not verify:** the exact realized cash/NAV delta of a 365-day run (no probe), and which outlet an agent would actually choose.
- **Queries used:** `marketPriceUnit|MARKET_PRICE_UNITS|DEFAULT_PRICE_PROFILES|BASE_PRICES_CENTS` in `engine/markets.ts`; `oilseedLbPerBushel` across `src/farmbench`; `channelSaleUnit|unit_by_crop|expectedUnit` in `tools/registry/market-channels.ts`; `spot_elevator` across `src/farmbench`; `sellSpotLot\(`; `marketPriceForLot|marketLotUnitMatches`; `counterpartySalePriceCents\(`; direct reads of `markets.json`, `sunflower.json`, `grain-handling.json`, `scenario.ts`, `calibrated-finance.ts`, `crop-quality.ts`, `direct-channels.ts`, `markets-tool-sell-spot.ts`, `market-system.ts`, `flower-contract.ts`, `lat.md/flowers.md`, `lat.md/marketing-channels.md`.
- **Evidence classes:** source-verified for every material claim; source-derived arithmetic for the ≈24-25× ratio; runtime-probed none; historical none.
