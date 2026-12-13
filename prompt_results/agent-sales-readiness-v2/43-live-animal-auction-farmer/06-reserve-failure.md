# Stage 6 - Reserve failure

Does a below-reserve auction leave the animal unsold and record a real loss in
state or ledger?

## What works

- `auctionSale` returns `sold: false`, `reason: 'RESERVE_NOT_MET'` (or
  `NO_BIDS`), zero gross/fee/shrink/net and `settlement: null`
  (`src/farmbench/engine/livestock-processing.ts:713-741`).
- The auction action returns `AUCTION_UNSOLD` with the result and leaves
  `state` unchanged (`src/farmbench/tools/livestock/registry-livestock-depth.ts:431-435`),
  so the animal is genuinely still in the herd.

## What is broken or missing

- **No loss is recorded.** The prompt requires "reserve failure must record a
  real unsold loss". The handler returns the untouched state and posts no
  ledger entry: no yardage, commission, transport or shrink on the failed trip
  (`registry-livestock-depth.ts:431-435`). The only effect is the returned code.
- **No notice or standing effect.** Nothing is written to notices, reputation or
  the herd movement history for a failed auction.
- **No enabling tool.** The data is just the `AuctionResult`
  (`livestock-processing.ts:658-676`); the agent is not told to lower the
  reserve (which it cannot do), improve welfare/grade, or use another outlet.
- **The reserve is not visible**, so the agent cannot predict a failure.

## How to fix

1. On an unsold auction, post a priced unsold cost (yardage × head plus a
   published transport fee) to `losses`/`cash`, append a `auction_unsold`
   movement or notice, and return `lossCents`.
2. Return `enablingTool: 'get_auction_quote'` (or a real reserve-adjustment
   tool) and `reserveCentsPerHead`/`winningBidCentsPerHead`.
3. Publish the reserve and the bid ladder before the sale.
