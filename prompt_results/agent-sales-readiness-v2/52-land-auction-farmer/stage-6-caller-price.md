# Stage 6 - Caller price

Question: attempt a caller-supplied price; confirm the engine-derived quote is authoritative and the caller price is rejected.

## What works

- The settlement price is the agent's bid (first-price), and the bid is validated against the engine/catalog reserve before clearing (`src/farmbench/tools/registry/land-auctions.ts:399-430`); a bid below reserve returns `AUCTION_BELOW_RESERVE` with `rejectionCode: 'BID_BELOW_ENGINE_RESERVE'` and no state change.
- Caller price-like keys `priceCents`, `purchasePriceCents`, `salePriceCents` are collected into `ignoredArgs` (`land-auctions.ts:395-400`) and never read for the parcel price - the actual price is `bidCents`.
- For a sale win, `marketValueCents` is capped by the cash paid, so a caller cannot book a NAV higher than it paid (`land-auctions.ts:600-640`).
- A bid above reserve is a legitimate caller input, not a price override: the engine still decides the reserve and the neighbour competition.

## What is broken or missing

- Caller price keys are ignored and echoed rather than rejected with an error (FB-52-04). Since the bid is the price authority, this is ergonomics, not settlement risk.

## Fix

See FB-52-04.
