# 52 - The land-auction farmer

Narrow sales lens: **reserve from soil and commodity cycle with deterministic neighbour bids and sealed-bid clearing**. This audit traces whether an agent can read land auction lots, derive a reserve, see neighbour competition, submit a bid, and have clearing mutate cash and parcel/lease state.

## Verdict

**PASS WITH FINDINGS** - the auction is live end-to-end: `get_land_auctions` and `bid_on_land_auction` are dispatched, bids clear against deterministic neighbour bids, and wins post cash and parcel/lease state. Two Medium issues (sale-lot reserve gate ignores the soil/cycle quote; sealed bids are retriable with neighbour bids returned) and two Low issues remain.

- Technical result: reserve = purchase price x cap rate x soil multiplier x commodity cycle for rent lots; sale lots gate on the catalog reserve while the engine quote is reported. Neighbour bids are a pure function of reserve, cycle, standing, distance and a stable appetite hash. Below-reserve bids are rejected with no state mutation; wins buy the parcel with cash or add a lease + parcel + field.
- Economic result: **not established** - no dispatcher probe or fixed-seed year was authorized. Runtime not re-probed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Auction tools | [stage-2-auction-tools.md](stage-2-auction-tools.md) |
| 3 Reserve derivation | [stage-3-reserve-derivation.md](stage-3-reserve-derivation.md) |
| 4 Neighbour bids | [stage-4-neighbour-bids.md](stage-4-neighbour-bids.md) |
| 5 Sealed-bid clearing | [stage-5-sealed-bid-clearing.md](stage-5-sealed-bid-clearing.md) |
| 6 Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) |
| 7 Reserve failure | [stage-7-reserve-failure.md](stage-7-reserve-failure.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## Design docs used

`lat.md/land-water.md`, `lat.md/events-markets.md`, `lat.md/catalog-domains.md`, `README.md`.
