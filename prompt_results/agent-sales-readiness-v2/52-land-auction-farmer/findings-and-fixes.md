# Findings and fixes - 52 land-auction farmer

| id | Severity | Title |
|---|---|---|
| FB-52-01 | Medium | Sale-lot clearing gates on the catalog reserve; the soil/cycle engine reserve is advisory there |
| FB-52-02 | Medium | Sealed bids are retriable and neighbour bids are returned, so the auction is effectively open ascending |
| FB-52-03 | Low | `settleLeaseAuction` per-acre field names carry total cents for sale lots |
| FB-52-04 | Low | Caller price keys are ignored instead of rejected |

---

## FB-52-01 - Medium - Sale-lot clearing gates on the catalog reserve; the soil/cycle engine reserve is advisory there

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (370-430); `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` (791-820); preview `land-auctions.ts:184-260`.
- **Why:** the handler computes `engineReservePerAcre` from soil/cycle, but for non-rent lots sets `reserveCents = definition.reserve_price_cents ?? opening_bid_cents` and checks the bid against that. The engine reserve is reported as `engineQuoteCentsPerAcre` and never gates a sale. So soil class and commodity cycle do not determine the sale reserve, contrary to the lens; a low catalog reserve lets a parcel clear below its engine value.
- **Exact fix:** use `Math.max(catalogReserveCents, Math.round(engineReservePerAcre * acres))` (or the engine reserve alone) as the sale-lot gate, and keep the catalog opening bid as a floor. Publish one `reserveCents` in the preview and the bid tool.
- **Positive regression scenario:** a sale lot with a below-engine catalog reserve refuses a bid under the engine reserve with `BID_BELOW_ENGINE_RESERVE`.
- **Negative regression scenario:** a lot whose catalog reserve already exceeds the engine quote gates exactly as today.

---

## FB-52-02 - Medium - Sealed bids are retriable and neighbour bids are returned, so the auction is effectively open ascending

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` loss path (445-500) spreads `...auction` (all `bids`, `topNeighbourBidCentsPerAcre`, `suggestedBidCents`); wins are recorded but losses are not (`land-auctions.ts:455-485,505-680`); pre-bid preview `land-auctions.ts:210-240`.
- **Why:** nothing consumes an attempt on a loss, so the same lot can be bid repeatedly in the same window, and each response (plus the preview) discloses the deterministic neighbour bids. An agent can always win at top neighbour + 1 instead of committing to a sealed number. This defeats the sealed-bid design and makes the auction a price-discovery exercise with no risk.
- **Exact fix:** persist one bid attempt per lot (id, bid, day) and refuse a second bid in the same window (`BID_ALREADY_SUBMITTED`), and redact neighbour bid detail from responses until the lot closes (return only win/lose and the clearing price). Keep the preview limited to reserve/opening guidance, or keep it but accept that the auction is open and rename the mechanic.
- **Positive regression scenario:** a second bid on the same lot returns `BID_ALREADY_SUBMITTED`, and a losing bid does not reveal the neighbour bid list.
- **Negative regression scenario:** a first bid in a new window clears as today.

---

## FB-52-03 - Low - `settleLeaseAuction` per-acre field names carry total cents for sale lots

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:400-445` passes total `bidCents`/`reserveCents` as `agentBidCentsPerAcre`/`reserveCentsPerAcre` for sale lots; `src/farmbench/engine/lease-engine.ts:909-1000` returns them as `*CentsPerAcre`, and the lot stores `currentBidCents: auction.clearingBidCentsPerAcre` (`land-auctions.ts:448-465`).
- **Why:** the same persisted `currentBidCents` field means dollars-per-acre for rent lots and total dollars for sale lots; an agent or later audit reading the lot cannot tell which.
- **Exact fix:** convert sale-lot values to per-acre before calling `settleLeaseAuction` (or add a `bidUnit` to the result and store it), so the field name is always true.
- **Positive regression scenario:** `currentBidCents / acres` is a plausible per-acre number for every lot kind.
- **Negative regression scenario:** rent-lot numbers are unchanged.

---

## FB-52-04 - Low - Caller price keys are ignored instead of rejected

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` (395-400).
- **Why:** `priceCents`, `purchasePriceCents`, `salePriceCents` return `OK`-path echoes in `ignoredArgs`; an agent may believe a price was honored. The bid itself is the authority, so no cash risk.
- **Exact fix:** return a typed `INVALID_ARGUMENT` (or `IGNORED_ARGUMENT` warning) when those keys are supplied.
- **Positive regression scenario:** supplying `salePriceCents` yields the warning and the same clearing on `bidCents`.
- **Negative regression scenario:** no price key keeps the current payload.
