# Stage 5 - Constants

Are `AUCTION_BASE_COMMISSION_BPS` and `AUCTION_RESERVE_FRACTION` actually
consumed by the sale path?

## What works

- `AUCTION_BASE_COMMISSION_BPS = 200` (`src/farmbench/engine/livestock-processing.ts:47`)
  is consumed by `auctionFeeSchedule` (`:540-563`), which the auction action
  calls (`registry-livestock-depth.ts:387-399`) and passes into `auctionSale`
  (`:423-430`). The fee schedule also applies the repeat-seller loyalty and
  premium-channel adjustments (`livestock-processing.ts:548-560`).
- `AUCTION_YARDAGE_CENTS_PER_HEAD = 150` (`livestock-processing.ts:50`) is
  consumed the same way and reported per head (`registry-livestock-depth.ts:490-497`).
- `AUCTION_BID_SPREAD_FRACTION = 0.16` (`:44`) is the default spread in
  `auctionBidsAtSpread` (`:1150-1158`) and is bounded by state standing
  (`:466-478`).
- `AUCTION_RESERVE_FRACTION = 0.85` is defined at
  `registry-livestock-depth.ts:89` and consumed at `:420-422` to set the reserve
  from the welfare-adjusted base.

## What is broken or missing

- **`AUCTION_RESERVE_FRACTION` is private and unobservable.** It is a module
  local `const` (not exported), never returned to the agent, and there is no
  reserve guidance read. The agent cannot know the reserve before the auction.
- **Reserve is a price the caller cannot influence**, yet the persona says the
  agent "sets a reserve"; a caller `reserveCentsPerHead` is echoed as ignored
  (`:371-380`).
- **`auctionSale` defaults commission to the literal `200`**, not the named
  constant (`livestock-processing.ts:687`), a duplicate that can drift from
  `AUCTION_BASE_COMMISSION_BPS`.
- **`AUCTION_SHRINK_PCT = 2.5`** is a private literal (`registry-livestock-depth.ts:88`)
  with no published basis.

## How to fix

1. Export and return `AUCTION_RESERVE_FRACTION` and the computed reserve in
   `get_auction_quote`; add an optional bounded `reserveCentsPerHead` argument
   if the agent is meant to set one.
2. Replace the `200` default with `AUCTION_BASE_COMMISSION_BPS`.
3. Publish the shrink basis or derive it from state.
