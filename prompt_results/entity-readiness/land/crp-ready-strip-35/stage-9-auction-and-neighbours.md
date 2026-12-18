# Stage 9 — Auction and neighbour competition

**Verdict: Fully functional.** The public auction path and the engine helper share one soil/cycle reserve; neighbour bids are deterministic and caller bids cannot forge a win or a below-reserve rent. Evidence: source-verified. Persona: seed `1`, standard, 365 days; runtime not re-probed.

## Complete trace

| Gate | Symbol / path | Registration | Handler → mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `get_land_auctions`, `bid_on_land_auction` | `land-auctions.ts` orders 106/107, domain `leases`, phase `*` / `M/A/E` | — | — | lots, reserve, neighbour preview, window | — | `land-auctions.ts:120–294,295–671` | source-verified |
| Reachable | bid | open window (`days 120–135` for the strip); not won/withdrawn; not already held; sufficient cash for sale | — | `UNKNOWN_AUCTION`, `AUCTION_CLOSED`, `AUCTION_NOT_OPEN`, `ALREADY_HELD`, `INSUFFICIENT_FUNDS` | exact codes + suggested bid | — | `land-auctions.ts:306–358,578–588` | source-verified |
| Executed | reserve | both read and bid call `engineReserveCentsPerAcre` → `leaseAuctionReserveCentsPerAcre` | uses catalog price + `soil_class C` + commodity cycle | — | `engineReserveCentsPerAcre`, `reserveCentsPerAcre` published | — | `land-auctions.ts:93–115,174–184,362–380`; `lease-engine.ts:791–813` | source-verified |
| Effective | neighbour bids | `neighbourAuctionBids` | deterministic from neighbour standing/distance/kind + cycle + increment; farm-only | — | `topNeighbourId`, `topNeighbourBidCentsPerAcre`, `neighbourBidCount` | — | `lease-engine.ts:842–891`; `land-auctions.ts:207–221,423–435` | source-verified |
| Executed | settlement | `settleLeaseAuction` | engine decides `won`/`BELOW_RESERVE`/`OUTBID`; rent win → lease+parcel+field; sale win → cash purchase with closing | lease/parcel/field/lot persisted | bid source `first_price_sealed_bid` | cash/land posting for sale | `lease-engine.ts:909–974`; `land-auctions.ts:429–668` | source-verified |
| Effective | anti-forgery | — | caller price keys echoed in `ignoredArgs`; below-reserve returns `AUCTION_BELOW_RESERVE`; won flag from engine only | unchanged on refusal | suggested bid names exact gate | none on refusal | `land-auctions.ts:381–421,457–483` | source-verified |
| Settled / durable | lot status | — | winning lot recorded `status:'won'` with year/day; second bid → `AUCTION_CLOSED` | persisted | — | once | `land-auctions.ts:541–550,636–645` | source-verified |

## Constants (published via `LEASE_AUCTION_PRICING`)

| Constant | Value | Source |
|---|---|---|
| `SOIL_RENT_MULTIPLIER` A+ / A / B+ / B / **C** | 1.12 / 1.07 / 1.01 / 0.96 / **0.82** | `lease-engine.ts:736–742` |
| `AUCTION_CAP_RATE` | 0.032 | `lease-engine.ts:735` |
| `COMMODITY_CYCLE_MIN` / `MAX` | 0.6 / 1.4 | `lease-engine.ts:733–734` |
| Strip sale reserve (catalog) | 6,300,000¢ (180,000 × 35), opening 6,200,000¢, days 120–135 | `catalog/data/land-auctions/auctions.json:17–26` |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `settleLeaseAuction` live | `lease-engine.ts:791,842,909`; `land-auctions.ts:429` | source-verified | Pass |
| Soil multiplier C=0.82, cap 0.032, cycle 0.6–1.4 | `lease-engine.ts:732–749` | source-verified | Pass |
| Public `bid_on_land_auction` and helper agree on reserve and soil class | `land-auctions.ts:362–380` vs `lease-engine.ts:791–813` | source-verified | Pass |
| Caller cannot forge winning bid or below-reserve rent | `land-auctions.ts:397–421,457–483` | source-verified | Pass |

## Findings

- None in this stage. LAND-C (published rent vs bid gate) is resolved: both paths publish `reserveCentsPerAcre`/`engineQuoteCentsPerAcre`/`windowCode` and the refusal names `BID_BELOW_ENGINE_RESERVE`/`BID_OUTBID_BY_NEIGHBOUR`.

## Resolved since prior audit

- Auction constants are no longer private (`LEASE_AUCTION_PRICING`), so the reserve is reproducible by reads (prior L-01).
