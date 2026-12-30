# Stage 9 — Auction and neighbour competition

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `get_land_auctions` (106), `bid_on_land_auction` (107), `request_rent_renegotiation` (108), `decide_rent_renegotiation` (108.5) — one entry each |
| Reachable | pass | bid requires auction open (days 250–265 for `auction_hill_quarter_rent`), parcel not held, bid within band and ≥ reserve |
| Executed | source-verified only | handler computes engine reserve, calls `settleLeaseAuction`, writes lease/parcel/field or sale parcel and ledger |
| Effective | **finding F3** | reserve is clamped to the band floor; soil-class multiplier and commodity cycle are economically inert for this parcel |
| Observable & recoverable | pass | `get_land_auctions` shows reserve, soil class, window code, daysUntilClose, top neighbour; rejection codes name suggested bid and `gateReserveSource` |
| Settled & durable | pass | rent win posts first installment at settlement (windows close after installments), lease + parcel + field persist; sale win debits cash and writes owned parcel |
| Repeatable & economical | pass (source) | deterministic neighbour bids; first-installment once key; cannot bid on won/withdrawn lot |

## Evidence matrix

| Step | Public tool/action | Registration | Handler | Engine | Night | Persisted state | Observation | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| List auctions | `get_land_auctions` | 106, `phase: '*'` | `land-auctions.ts` | `engineReserveCentsPerAcre`, `rentAuctionReserveCentsPerAcre`, `neighbourAuctionBids` | closes expired lots in `financial-lifecycle.ts` | reads/writes no state (closes via lifecycle) | `soilClass`, `reserveCentsPerAcre`, `topNeighbourId`, `windowCode`, `daysUntilClose`, `isOpen` | `land-auctions.ts:144-330`, `lease-engine.ts#closeExpiredLandAuctions` | source-verified |
| Bid | `bid_on_land_auction` | 107, M/A/E | handler | `settleLeaseAuction`; band check; `createLeaseAgreement` on win; `parcelSaleQuoteCents` and `parcelClosingCostsCents` for sale | — | lot `won`; lease + parcel + field (rent) or owned parcel (sale) | result `reserveCents`, `gateReserveSource`, `ignoredArgs` | `land-auctions.ts:329-820` | source-verified |
| Reserve math | — | — | `leaseAuctionReserveCentsPerAcre` | `round(340000 × 0.032 × 0.82 × cycle)` = 8,922¢/acre at cycle 1 | — | — | then `rentAuctionReserveCentsPerAcre` clamps to band [24,500, 33,000] → **24,500** | `lease-engine.ts:751-832`, `land-auctions.ts:82-120` | source-verified |
| Soil multipliers | — | — | `LEASE_AUCTION_PRICING.soilRentMultiplier` = A+ 1.12, A 1.07, B+ 1.01, B 0.96, C 0.82 | — | — | — | — | `lease-engine.ts:751-768` | source-verified |
| Neighbour bids | — | — | `neighbourAuctionBids` (standing, distance, appetite hash, cycle, increment) | deterministic, seed-independent | — | — | used in `get_land_auctions` preview and `settleLeaseAuction` | `lease-engine.ts:835-910` | source-verified |
| Bid gate | — | — | `settleLeaseAuction` | rejects below reserve (`BELOW_RESERVE`) and below top neighbour (`OUTBID`) | — | — | `AUCTION_BELOW_RESERVE`, `AUCTION_OUTBID`, `suggestedBidCents` | `lease-engine.ts:913-1006`, `land-auctions.ts:460-530` | source-verified |
| Rent win settlement | auto at bid | — | handler | posts first installment once with `settlement:lease-auction-first:` key; cash portion + payable portion | `leaseRentNight` owns later installments | `landAuctions.lots` won, `leases.agreements`, `land.parcels` leased, new field |— | `land-auctions.ts:590-690` | source-verified |

## Findings

- **F3 (Medium)** — For `hill_quarter_160`, `leaseAuctionReserveCentsPerAcre` returns `round(340,000 × 0.032 × 0.82 × cycle) = 8,922¢/acre` at cycle 1, but both `rentAuctionReserveCentsPerAcre` (auction path) and `catalogLeaseRentPerAcreCents` (`create_lease`) clamp to `LEASE_RENT_PER_ACRE_BAND_CENTS.min = 24,500`. Every catalog parcel (including the A+ 680,000¢/acre `irrigated_120`, whose quote is 24,371) lands on the same 24,500 floor, so the published soil-class multiplier, the 0.032 cap rate and commodity-cycle variation have **no observable effect** on the advertised or chargeable rent for this parcel. The auction still enforces the reserve, but the advertised mechanism ("weaker C soil commands lower rent") is dead.
- Below-reserve is rejected twice (handler band check and `settleLeaseAuction`), and a bid below the top deterministic neighbour bid loses (`OUTBID`); a caller cannot forge a win.
- For a rent win the auction closes on day 265, after both canonical installment days (1 and 215), so the handler posts the first installment at settlement and marks it once; later installments are settled by Night. This is live source behaviour, not dead code.
- Neighbour bids are stable functions of neighbour id/standing/distance and the commodity cycle, and the handler filters `kind === 'farm'` neighbours only.

## Stage verdict

**Partially functional** — the auction, neighbour competition and bid gates are live and cannot be forged, but the soil-class/cycle pricing is neutralised by the band clamp (F3).

