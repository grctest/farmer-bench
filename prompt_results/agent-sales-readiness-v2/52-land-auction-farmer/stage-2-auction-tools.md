# Stage 2 — Auction tools

## Scope

Call `landAuctionsToolEntries` and `get_land_auctions` through the dispatcher;
is a bid/settle action also exposed?

## Source chain

- `landAuctionsToolEntries` (`src/farmbench/tools/registry/land-auctions.ts`,
  line 144) registers four ordered entries:
  - `get_land_auctions` (order 106, domain `leases`, phase `*`),
  - `bid_on_land_auction` (order 107, domain `leases`, phase `M/A/E`),
  - `request_rent_renegotiation` (order 108),
  - `decide_rent_renegotiation` (order 108.5).
- The registry spreads the group into the tool list at
  `src/farmbench/tools/registry.ts` line 207, and the input schema for
  `bid_on_land_auction` accepts `auctionId`, `bidCents`, `bidCentsPerAcre`,
  `bid` (`src/farmbench/tools/input-schema-fallbacks.json` → `tools`).
- `get_land_auctions` synthesises every catalog lot, computes
  `engineReserveCentsPerAcre` via `leaseAuctionReserveCentsPerAcre`, the
  banded `reserveCentsPerAcre` via `rentAuctionReserveCentsPerAcre`, and the
  neighbour bids via `neighbourAuctionBids`.

## Runtime evidence (seed 1)

Probe: `probes/probe-land-auction.seed1.ts`.

| Call | Result |
|---|---|
| `get_land_auctions` `{}` | `OK`, 6 lots (4 rent, 2 sale) with `reserveCentsPerAcre`, `engineReserveCentsPerAcre`, `windowCode`, `topNeighbourId`, `topNeighbourBidCentsPerAcre`, `neighbourBidCount` |
| `bid_on_land_auction` unknown id | `UNKNOWN_AUCTION` |
| `bid_on_land_auction` before window | `AUCTION_NOT_OPEN` |
| `bid_on_land_auction` after window | `AUCTION_CLOSED` |
| `bid_on_land_auction` on an already-held parcel | `ALREADY_HELD` |
| `bid_on_land_auction` on a second attempt after a win | `AUCTION_CLOSED { status: "won" }` |

Lot table (opening, seed 1):

| Lot | Kind | Acres | Soil | Engine reserve/acre | Gate reserve/acre | Top neighbour bid/acre |
|---|---|---|---|---|---|---|
| `auction_hill_quarter_rent` | rent | 160 | C | 8,922 | 24,500 | 26,563 |
| `auction_home_place_rent` | rent | 40 | B | absent (no purchase price) | 28,000 | 30,357 |
| `auction_river_bottom_rent` | rent | 80 | A | 17,805 | 24,500 | 26,563 |
| `auction_irrigated_rent` | rent | 120 | A+ | 24,371 | 24,500 | 26,563 |
| `auction_crp_ready_sale` | sale | 35 | C | 4,723 | 180,000 (catalog) | 198,944 |
| `auction_dads_place_sale` | sale | 240 | B+ | 25,533 | 790,000 (catalog) | 873,143 |

## What works

- Both the read tool and the bid/settle action are exposed, ordered, and
  reachable through the dispatcher with the correct phase gate.
- Window, unknown-lot, already-held, and post-win guards all reject cleanly
  and leave state untouched.
- The listing carries per-lot soil class, parcel features (`programEligible`,
  `floodRisk`) and the parcel's own reserve fields.

## What is broken or missing for an AI agent

- **Medium — `auction_home_place_rent` is permanently unreachable.** The lot
  names `home_place_40`, which the opening farm already leases, so the bid
  returns `ALREADY_HELD` (probe). The catalog therefore ships one dead lot and
  the `kind: 'renewal'` branch in the handler has no catalog lot that uses it.
- **Low — `get_land_auctions` is un-paginated but the observation is capped**
  (`SALES_SLICE_LIMIT = 4`), so the two views disagree on how many lots exist.
- **Low — `get_land_auctions` lists lots outside their window** (with
  `windowCode`), which is useful, but there is no `enablingTool` /
  `winAtCentsPerAcre` summary for an agent that only inspects the listing.

## How to fix

- In `get_land_auctions`, skip a lot whose parcel is already held (or list it
  as `kind: 'renewal'` and route it to the existing lease-renewal path) so a
  dead lot cannot be advertised.
- Add `winAtCentsPerAcre` (the same value the observation computes) to the
  listing.
- Add a catalog lot/generator for a `renewal` kind if the renewal path is meant
  to be exercised.

