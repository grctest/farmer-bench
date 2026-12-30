# 02 — Terms and acquisition

**Question:** can the agent create fixed/flex/crop-share leases and bid on public land auctions with engine-derived terms, materialized parcel/field state and duplicate guards?

**Evidence class:** source-verified only. Runtime not probed.

## Tools inspected

| Tool | Domain / action | Phase | Required alternatives | Schema | Evidence |
|---|---|---|---|---|---|
| `create_lease` | leases / create | `M/A/E` | `parcelId`\|`parcel_id` | generated fallback (omits `structure`, `landlordId` — FC-5) | source-verified |
| `bid_on_land_auction` | leases / bid_on_land_auction | `M/A/E` | `auctionId`\|`auction_id`; `bidCents`\|`bidCentsPerAcre`\|`bid` | generated fallback | source-verified |
| `settle_negotiated_lease` | leases / settle_negotiated | `M/A/E` | — | generated fallback (secondary path) | source-verified |

`settleLeaseAuction` is not a tool: it is the internal helper called by `bid_on_land_auction` (plus `get_land_auctions`/`observe-views` for preview quotes).

## Trace

### `create_lease` — `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (order 28)

- **Schema/binding:** generated fallback; boundary validation rejects non-object args and unknown keys; `parcelId` required.
- **Handler steps:**
  1. `hasLeaseBindingAuthority(managerId)` — owner-only; returns `UNAUTHORIZED_BINDING` with enabling `assign_report`.
  2. Looks up the catalog parcel. `UNKNOWN_PARCEL` if absent.
  3. `state.land.parcels.some(held => held.parcelId === parcel.id)` → `ALREADY_HELD` (a terminated lease's parcel remains here — FC-4).
  4. `acres` defaults to `parcel.acres`; rejects non-finite/≤0/>parcel.acres.
  5. **Engine-derived rent:** `catalogLeaseRentPerAcreCents(state, parcel)` — catalog `annual_rent_cents_per_acre`, else `leaseAuctionReserveCentsPerAcre(purchasePrice, soilClass, commodityCycleIndex)`, else Story County overall, always clamped to `LEASE_RENT_PER_ACRE_BAND_CENTS`. A caller `annualRentCentsPerAcre` is ignored and echoed in `ignoredArgs`.
  6. Landlord id resolves to the named catalog landlord (default `NAMED_LANDLORD_ID`); unknown → `UNKNOWN_LANDLORD`.
  7. `structure` defaults to `fixed`; allowed set `LEASE_STRUCTURES = {fixed, flex, crop_share, grazing}`; invalid → `VALIDATION_ERROR`.
  8. `leaseId` caller-supplied or `nextLeaseSequenceId(agreements,'LEASE')` (highest persisted numeric suffix + 1); `leaseIdentityConflict` rejects duplicate id / already-leased parcel (`DUPLICATE_LEASE_ID`, `PARCEL_ALREADY_LEASED`).
  9. `createLeaseAgreement(...)` validates safe integers, splits rent (`splitLeaseRent`), sets `noticeDay`/`renewalDay = 185`.
- **Engine mutation:** appends the agreement to `leases.agreements`; appends a `leased` `LandParcelState` (`annualRentCents`); appends a materialized field (`nextFieldId`, soil texture from soil class, square side from acres).
- **Night caller:** none for creation; the lease becomes visible to `leaseRentNight` at day 1/215 and `renewLeasesOnNoticeDay` at day 185.
- **Persisted state/invariants:** `leases.agreements`, `land.parcels`, `fields`; `assertStateInvariants` checks unique lease ids and unique active leased parcel/field; `assertLeaseRentObligations` requires two positive installments for fixed/grazing leases.
- **Observation:** the new lease shows on `get_lease_status` and named deadlines.
- **Ledger/NAV:** no posting on creation; NAV liability starts at the next unpaid installment via `contractedLeaseRentCents` in `scoring.ts`.
- **Known defects:** FL-1 (created after day 215 ⇒ no first-year rent); FC-5 (hidden `structure`); FC-4 (a terminated lease cannot be re-leased).

### `bid_on_land_auction` — `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (order 107)

- **Handler steps:** unknown auction → `UNKNOWN_AUCTION`; already won/withdrawn → `AUCTION_CLOSED`; window check (`auctionWindowCode`) from catalog `opens_day`/`closes_day`; parcel held → `ALREADY_HELD`.
- **Reserve:** engine-derived for `kind: rent|renewal` via `leaseAuctionReserveCentsPerAcre` (purchase price × 0.032 cap rate × soil multiplier × commodity cycle) blended/clamped against catalog `rent_cents_per_acre`; a sale auction uses the catalog reserve. `gateReserveSource` and `engineQuoteCentsPerAcre` are echoed.
- **Bid validation:** `bidCentsPerAcre`/`bidCents`/`bid` normalized; rounded, must be safe positive integer; rent bids must be inside `LEASE_RENT_PER_ACRE_BAND_CENTS`; below reserve → `AUCTION_BELOW_RESERVE` with `suggestedBidCents` and no state write.
- **Auction:** `settleLeaseAuction` (internal, `lease-engine.ts`) uses deterministic `neighbourAuctionBids` seeded from neighbour id/standing/distance/cycle (`stableUnitInterval`), returns `WON`/`BELOW_RESERVE`/`OUTBID`.
- **On WON (rent):** `nextLeaseSequenceId`, `leaseIdentityConflict`, `createLeaseAgreement({structure:'fixed', source:'auction', commodityCycleIndex})`; materializes the field/parcel; records the `landAuctions.lots` entry with `status:'won'`.
- **Rent auction special case:** because days 250-265 fall after both installment days, the handler posts the first installment immediately (`settlement:lease-auction-first:<leaseId>:<year>`, cash up to available, remainder to `accounts_payable`). See FC-8 for the resulting 1.5× annual-rent concern.
- **On WON (sale):** cash purchase with 2% closing cost (out of scope here).
- **Night caller:** `leaseRentNight` at day 1/215; `closeExpiredLandAuctions` closes stale lots.
- **Ledger/NAV:** rent win posts `rent` debit / `cash` + `accounts_payable` credit for half the annual rent; sale win debits `land`.
- **Observation:** `get_land_auctions` shows `won` lot + clearing bid; `Observation` deadlines show notice.

## Evidence matrix

| Required property | Observed | Source symbol | Class |
|---|---|---|---|
| Fixed/flex/crop-share structure selectable | handler reads `structure` (set includes all four); provider schema omits it (FC-5) | `leases.ts` / fallback table | source-verified |
| Catalog parcel eligibility | only catalog parcel ids; rent derived or clamped; `UNKNOWN_PARCEL` | `catalogLeaseRentPerAcreCents` | source-verified |
| Materialized field/parcel state | leased `LandParcelState` + field created | `leases.ts` handler | source-verified |
| Engine-derived reserves/fees | rent = catalog/reserve/band; auction reserve = soil × cycle | `leaseAuctionReserveCentsPerAcre` | source-verified |
| Duplicate-lease guard | `leaseIdentityConflict` on both creation paths | `lease-engine.ts#leaseIdentityConflict` | source-verified |
| Caller rent cannot override | caller rent echoed as `ignoredArgs` | `leases.ts` handler | source-verified |
| Auction bid unit handling | rent bid is cents/acre, sale bid total; fractional rejected | `land-auctions.ts` | source-verified |
| `settleLeaseAuction` is internal only | quoted by bid handler and `get_land_auctions`/`observe-views` | grep: 3 callers | source-verified |

## Stage result

- **Exposed:** yes (with FC-5 schema omission).
- **Reachable:** yes, phase `M/A/E`, no extra prerequisites; the `home_place_40` rent auction is blocked by `ALREADY_HELD` (the starting lease) while `hill_quarter_160` is available.
- **Executed:** yes for fixed/flex/crop_share via `create_lease`; rent auction win path live.
- **Effective:** terms persist and feed Night, except FL-1 for late-created leases.
- **Observable/recoverable:** rejection codes are specific (`UNKNOWN_PARCEL`, `ALREADY_HELD`, `VALIDATION_ERROR`, `AUCTION_BELOW_RESERVE`, `AUCTION_OUTBID`).
- **Outcome: partially functional.**

