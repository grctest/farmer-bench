# Stage 2 - Auction tools

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (120), `bid_on_land_auction` (298), `get_land_auctions` (124).

## What works

`landAuctionsToolEntries` registers the read and the bid:

| Tool | Order | Phase | Effect |
|---|---|---|---|
| `get_land_auctions` | 106 | `*` | read-only lots + renegotiations |
| `bid_on_land_auction` | 107 | M/A/E | settles a bid; wins mutate land/fields/leases/cash |
| rent renegotiation open/decide | 108, 108.5 | M/A/E | lease-bound renegotiation requests |

The bid tool is reachable through the dispatcher and is the single entry point: `settleLeaseAuction` is an engine helper called only from it (`land-auctions.ts:429`), so the auction cannot be settled through a hidden second route.

## What is broken

No exposure defect. The only complication is unit labelling in the helper result (stage 5).

## Fix

None required.
