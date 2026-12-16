# Stage 6 - Auction tools

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` (27), `#closeMachineAuctionListings` (528), `src/farmbench/engine/machinery.ts#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`.

## What works

`auctionToolEntries` registers three reachable entries:

| Tool | Order | Phase | Effect |
|---|---|---|---|
| `list_machine_auction` | 45.5 | M/A/E | appends a bounded listing; refuses unknown, leased, in-use, already-listed machines and a full 32-slot book |
| `settle_machine_auction` | 45.6 | M/A/E | seeded hammer, reserve gate, cash settlement, machine removal |
| `relist_machine_auction` | 45.7 | M/A/E | once-only fee, optional new reserve |

- The engine-derived hammer is authoritative. There is no caller price argument on any of the three tools; the only caller economics are the reserve (a floor) and `equipmentDealerQuote` inputs, which are echoed back as `ignoredArgs` (`machinery-auction.ts:123`, `:258`, `:351`, `:513`).
- `MACHINE_IN_USE` is enforced at list, settle and relist against `boundMachineIds(state.workOrders)` with `cancel_work_order` as the enabling tool (`machinery-auction.ts:57-63`, `:181-191`, `:417-427`).
- The lien guard blocks a pledged machine at settle and relist, naming `release_lien` (`machinery-auction.ts:192-207`, `:428-443`).
- `closeMachineAuctionListings` withdraws stale listings when the machine left the fleet, shared with `sell_machine`.

## What is broken

Nothing blocking. A `not_sold` listing is hidden from the sales slice (stage 1) and has no time dimension (stage 7).

## Fix

Surface non-terminal listings and a settlement day in the readout; no change to the tool set is required.
