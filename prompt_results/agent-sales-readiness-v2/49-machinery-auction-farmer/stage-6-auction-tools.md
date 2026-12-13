# Stage 6 - Auction tools

Question: call `auctionToolEntries` entries through the dispatcher; is the engine-derived quote authoritative and a caller-supplied price rejected?

## What works

- `auctionToolEntries` exposes three tools - `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:28-534`) - and is spread into `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:1616`), so all three are dispatched.
- No tool accepts a hammer price: the only economic argument is `reservePriceCents`, which is a legitimate seller control validated as a non-negative safe integer (`machinery-auction.ts:105-125`, `410-425`). Price-like keys flow through `equipmentDealerQuote`'s ignored-args echo (`machinery-auction.ts:36-42,132-138`).
- The hammer comes from the engine (`auctionRealisedGrossCents`) and settlement from `auctionSettlement` - the handler never substitutes a caller number.
- `MACHINE_IN_USE` is enforced on list, settle and relist (`machinery-auction.ts:57,179,411`).

## What is broken or missing

- **No bidding action exists.** The auction is a single engine-drawn hammer; the agent can list, set a reserve, settle and relist but cannot place or see individual bids. If "bidding" is part of the intended auction tech tree, it is missing. See FB-49-03.
- The relist path is the only way to retry a failed reserve, and it costs 7,500c; there is no withdraw tool (a listing can only be closed by selling the machine through another outlet, which marks it `withdrawn` via `closeMachineAuctionListings`).

## Fix

See FB-49-03; optionally add a `withdraw_machine_auction` action that closes a listing without fee.
