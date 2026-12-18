# Stage 2 - Auction tools exposed and reachable

Question: call `landAuctionsToolEntries` and `get_land_auctions` through the dispatcher; is a bid/settle action also exposed?

Status: **works** - four entries are registered and the read/bid pair is dispatcher-reachable. One duplication issue.

## What the docs say

`lat.md/tool-plumbing.md` (Land and manure): `landAuctionsToolEntries` registers four entries - `get_land_auctions` at 106, `bid_on_land_auction` at 107, and rent-renegotiation entries at 108/108.5. `lat.md/land-water.md` (Leases): the public `bid_on_land_auction` replaces the internal `settleLeaseAuction` helper.

## What the code does

`src/farmbench/tools/registry/land-auctions.ts:120-861` (`landAuctionsToolEntries`) registers:

| Order | Tool | Phase | Role |
|---|---|---|---|
| 106 | `get_land_auctions` | `*` | Read catalog lots merged with recorded outcomes and renegotiations |
| 107 | `bid_on_land_auction` | `M/A/E` | Bid **and** settle atomically (clearing, state mutation) |
| 108 | `request_rent_renegotiation` | `M/A/E` | Record a pending rent request |
| 108.5 | `decide_rent_renegotiation` | `M/A/E` | Accept/refuse the request |

- The group is spread into the registry at `src/farmbench/tools/registry.ts:206`.
- Required arguments are declared at `src/farmbench/tools/registry.ts:535-538` (`auctionId|auction_id` plus one of `bidCents|bidCentsPerAcre|bid`), so an empty native call fails as `VALIDATION_ERROR` rather than reaching `UNKNOWN_AUCTION`.
- The generated provider schema for `bid_on_land_auction` contains `auctionId`, `bid`, `bidCents` and `bidCentsPerAcre` (`src/farmbench/tools/input-schema-fallbacks.json`, entry `"bid_on_land_auction"`).
- There is no separate "settle" tool: the bid handler computes the sealed-bid clearing through `settleLeaseAuction` (`land-auctions.ts:429-435`) and commits the win in the same call. That matches the sealed-bid design (one atomic bid/settle) rather than a missing action.

### Probe (seed 1, day 1)

- `get_land_auctions` -> `ok: true`, six lots.
- `bid_on_land_auction { auctionId: 'auction_hill_quarter_rent', bidCentsPerAcre: 9000 }` -> `ok: false`, `AUCTION_NOT_OPEN` (window is day 250-265), proving the entry is dispatched and phase-reachable.
- `bid_on_land_auction { auctionId: 'auction_does_not_exist' }` -> `UNKNOWN_AUCTION`.

## What works

- Both actions are exposed, ordered, phase-gated and reachable through `invokeTool`.
- The bid tool returns structured data (`bidUnit`, `reserveCents`, `engineQuoteCentsPerAcre`, the neighbour bid array, `ignoredArgs`) on the branches that process a bid.

## What is broken or missing for an AI agent

- **Duplicate rent-request writer.** `negotiate_lease` in `src/farmbench/tools/registry/community.ts:1683-1767` writes the same `landAuctions.renegotiations` seam as `request_rent_renegotiation`, but computes the proposal from a standing discount instead of the commodity cycle. Two tools, one state field, two pricing bases; the decision tool (`decide_rent_renegotiation`) re-prices both.
- **No unit on the read side.** The same `bid`/`bidCents` argument is per-acre for rent and total for sale; `bidUnit` is only returned after a bid is processed.
- **No preview of the full bid ladder.** `get_land_auctions` publishes only the top neighbour bid and count (`land-auctions.ts:253-265`); the full list appears only in the result after a bid.

## Fix

1. Retire `negotiate_lease` or route it through the same `renegotiateLeaseRent` quote so one seam has one pricing basis.
2. Publish `bidUnit` on every lot in `get_land_auctions` (and in the lot state).
3. Optionally publish the full deterministic neighbour ladder (it is seed-independent and cheap) so a sealed bid can be reasoned about before committing.
