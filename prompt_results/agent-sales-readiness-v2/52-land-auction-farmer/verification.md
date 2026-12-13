# Verification - 52 land-auction farmer

## Method

Source-only audit of `/workspace/farmer-bench` under the batch rules: no app run, no dispatcher probe, no live model provider, no test suite. Runtime behavior is marked "not re-probed".

## What was verified (source)

- Tools: `landAuctionsToolEntries` - `get_land_auctions`, `bid_on_land_auction`, `request_rent_renegotiation`, `decide_rent_renegotiation` (`src/farmbench/tools/registry/land-auctions.ts:128-869`).
- Reserve: `leaseAuctionReserveCentsPerAcre` (`src/farmbench/engine/lease-engine.ts:791-820`), `commodityCycleIndex` (756-790), wrapper `engineReserveCentsPerAcre` (`land-auctions.ts:102-125`).
- Neighbour bids: `neighbourAuctionBids`, `stableUnitInterval` (`lease-engine.ts:825-900`).
- Clearing: `settleLeaseAuction` (`lease-engine.ts:909-1000`); win settlement (`land-auctions.ts:480-681`); reserve failure (`land-auctions.ts:399-430,465-500`).
- Observation: `auctions.landLots` (`src/farmbench/engine/observe-views.ts:1057-1090`).

## What was not verified

- No fixed-seed run, no dispatcher invocation, no cash/NAV/lease measurement. **Runtime not re-probed.**
- Profitability of auction participation.

## Evidence summary

| Claim | Evidence | Label |
|---|---|---|
| Bid/settle action is exposed | land-auctions.ts:306-681 | source-verified |
| Reserve uses soil and cycle | lease-engine.ts:791-820 | source-verified |
| Sale-lot gate uses catalog reserve | land-auctions.ts:370-430 | source-verified |
| Neighbour bids are deterministic and consumed | lease-engine.ts:842-1000; land-auctions.ts:432-445 | source-verified |
| Win posts cash and parcel/lease state | land-auctions.ts:505-681 | source-verified |
| Failed bid leaves no record and returns bids | land-auctions.ts:445-500 | source-verified |
| Fixed-seed outcome | none executed | runtime not re-probed |
