# Stage 9 — Auction and neighbour competition

## Scope

The `auction_crp_ready_sale` lot, lease-auction reserve and neighbour logic, public bidding, and the no-forged-win / no-below-reserve gates.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Exposed | Pass | `get_land_auctions` (`land-auctions.ts:107`, phase `*`) and `bid_on_land_auction` (`land-auctions.ts:329`, phase `M/A/E`; generated schema requires `auctionId`/`auction_id` and `bidCents`/`bidCentsPerAcre`/`bid`). One registration each. | source-verified |
| Catalog lot | Pass | `auctions.json` sale lot `auction_crp_ready_sale`: parcel `crp_ready_strip_35`, reserve 6,300,000¢, opening 6,200,000¢, days 120–135, 5% neighbour increment. It opens after the lease installments, so the sale variant is the applicable auction. | source-verified |
| Reserve math | Pass | `LEASE_AUCTION_PRICING` exposes `AUCTION_CAP_RATE = 0.032`, `COMMODITY_CYCLE_MIN = 0.6`, `COMMODITY_CYCLE_MAX = 1.4`, and `SOIL_RENT_MULTIPLIER` A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82. `leaseAuctionReserveCentsPerAcre(180000, 'C', 1)` = **4,723¢/acre**; `create_lease` and rent auctions share this function. | source-verified (arithmetic) |
| Sale gate | Pass | `bid_on_land_auction` resolves the catalog parcel, checks the window, checks `ALREADY_HELD`, refuses a bid below the sale reserve with `AUCTION_BELOW_RESERVE`, and uses the catalog total reserve as the gate (`gateReserveSource: 'catalog_reserve'`). The sale gate is not disguised as the per-acre rent reserve. | source-verified |
| Neighbour competition | Pass | `neighbourAuctionBids` is deterministic from neighbour id/standing/distance and commodity cycle; `settleLeaseAuction` compares the agent bid to the top neighbour bid and returns `WON`, `BELOW_RESERVE` or `OUTBID`. A caller bid is whole-cents validated before any write; `priceCents`/`purchasePriceCents`/`salePriceCents` are ignored. | source-verified |
| Cannot forge win/reserve | Pass | A below-reserve bid is refused before `settleLeaseAuction` and again inside it; the sale branch has no caller-supplied clearing amount. Rent creation does not accept caller annual rent; bid rent is clamped to the published cash-rent band. | source-verified |
| Executed / effective | Pass | A winning sale bid posts a `land`/`cash` ledger entry, creates the owned parcel and field, and records a won lot. The sale `marketValueCents` is bounded to `min(catalogQuote, totalCents)` so an under-reserve bid cannot mint NAV. | source-verified |
| Cost basis | Fail (medium) | The sale-auction branch does not record the actual purchase basis, so `sell_land` later uses the catalog-derived basis (CRP-07). | source-verified |
| Held-lot observable | Fail (low) | `get_land_auctions` does not consult `state.land.parcels`; a won/held parcel still appears open (CRP-10). The bid handler itself refuses with `ALREADY_HELD`. | source-verified |
| Observation / persistence | Pass | `get_land_auctions` returns soil class, `parcelFeatures`, `programEligible`, reserve and neighbour counts; won lots persist in `state.landAuctions.lots` and `assertStateInvariants` keeps lot identities/status bounded. | source-verified |

## Outcome

**Partially functional.** The reserve, neighbour and anti-forgery gates are sound. The auction purchase's basis mismatch (CRP-07) and stale held-lot projection (CRP-10) remain.

## Findings referenced

CRP-07, CRP-10.
