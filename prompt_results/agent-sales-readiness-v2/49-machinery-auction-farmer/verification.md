# Verification - 49 machinery-auction farmer

## Method

Source-only audit of `/workspace/farmer-bench` under the batch rules: no app run, no dispatcher probe, no live model provider, no test suite. Runtime behavior is marked "not re-probed".

## What was verified (source)

- Auction math: `auctionRealisedGrossCents`, `auctionMeetsReserve`, `auctionHammerWithReserve`, `auctionSettlement`, `AUCTION_RELIST_COST_CENTS`, `AUCTION_MARKET_NOISE_PCT`, `AUCTION_HOURS_SCALE`, `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` (`src/farmbench/engine/machinery.ts:1890-2200`).
- Auction tools: `auctionToolEntries` - `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `closeMachineAuctionListings` (`src/farmbench/tools/registry/machinery-auction.ts:28-534`), spread into `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:1616`).
- Observation estimate: `src/farmbench/engine/observe-views.ts:1057-1090`; seed `energyWeatherSeedForState` (`src/farmbench/engine/diversified-enterprises.ts:133-140`).
- Work-order binding: `boundMachineIds` (`src/farmbench/engine/scheduler/work-orders.ts:1761`).

## What was not verified

- No fixed-seed run, no dispatcher invocation, no hammer/cash/NAV measurement. **Runtime not re-probed.**
- Profitability of auction trading.

## Evidence summary

| Claim | Evidence | Label |
|---|---|---|
| Hammer uses book x condition x hours x age x noise | machinery.ts:2035-2100 | source-verified |
| Reserve gates settlement | machinery.ts:2102-2116; machinery-auction.ts:222-250 | source-verified |
| Settlement posts cash + gain/loss and removes machine | machinery-auction.ts:252-330; machinery.ts:2183-2200 | source-verified |
| Relist fee charged once | machinery-auction.ts:418-470 | source-verified |
| Estimate seed/basis differ from settlement | observe-views.ts:1057-1090; machinery-auction.ts:196-215 | source-verified |
| Fixed-seed outcome | none executed | runtime not re-probed |
