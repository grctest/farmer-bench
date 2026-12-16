# Stage 5 — Constants

Question: are `AUCTION_BASE_COMMISSION_BPS` and `AUCTION_RESERVE_FRACTION` actually consumed by the
sale path?

## What works

- **source-verified** `AUCTION_BASE_COMMISSION_BPS = 200` (`src/farmbench/engine/livestock-processing.ts:45`) is consumed by `auctionFeeSchedule` (`:540-560`): 200 bps base, minus 25 bps for a repeat seller (floor 100), plus 50 bps for a premium channel. The tool passes that schedule to `auctionSale` (`registry-livestock-depth.ts:389-430`).
- **source-verified** `AUCTION_RESERVE_FRACTION = 0.85` is defined in the tool registry (`registry-livestock-depth.ts:89`) and used to compute `reserveCentsPerHead = round(welfareAdjustedBase × 0.85)` (`:421-423`), which `auctionSale` enforces.
- **source-verified** `AUCTION_YARDAGE_CENTS_PER_HEAD = 150` is consumed by the same schedule.

## What is broken

- **source-verified** `AUCTION_RESERVE_FRACTION` lives only in the tool registry as a local constant, not in the engine or a catalog, so the reserve policy is not part of the published engine surface and cannot be read by the quote preview (which omits reserve guidance).
- **source-verified** The commission constants are engine-owned but the premium-channel flag is a caller boolean (`input['premiumChannel'] === true`), which changes the fee upward at the caller's request.

Fix: move the reserve fraction to the engine, and derive the premium channel from the buyer/standing rather than a caller flag.
