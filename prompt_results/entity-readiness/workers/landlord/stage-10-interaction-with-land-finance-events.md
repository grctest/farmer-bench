# Stage 10 — Interaction with land, finance and events

**Verdict: Pass with Medium caveat (LL-09).** A lease binds a real catalog parcel and a real field, land/conservation state reflects it, landlord-driven renewal/rent/clawback notices mutate persisted state through Night systems, and crop-share output passes the graded sale gates. Grazing/auction lease paths lack the owner gate and named-lessor stamp.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `create_lease`, `bid_on_land_auction`, `lease_pasture`, `get_land_auctions`, `settle_crop_share`, `get_lease_status`. |
| Reachable | Pass | Auction windows are published by `get_land_auctions` with `daysUntilClose` and window codes. |
| Executed | Pass | Auction win creates lease+parcel+field (`land-auctions.ts:494-573`); Night renewal/rent/clawback systems run from `createFinanceSystem`. |
| Effective | Pass | Leased parcel `tenure:'leased'`, `annualRentCents` set; grazing writes pasture seam; conservation set-aside removes crop development via CRP cover enforcement. |
| Observable and recoverable | Pass | `LEASE_RENEWAL`, `LEASE_CLARITY_BREACH`, `RENT_RENEGOTIATION_*` notices; deadlines for notice/renewal/rent. |
| Settled and durable | Pass | Ledger postings and persisted markers survive ticks/year; once keys prevent double settlement. |
| Repeatable and economical | Partial | Repeated auction/renewal cycles work; ungated grazing/auction binding is the caveat. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Lease binds a real field | `create_lease` adds parcel + field with `parcelId`, `nextFieldId` (`leases.ts:480-513`); auction path uses `fieldForParcel` (`land-auctions.ts:486-540`) | source-verified |
| Conservation set-asides reflected in land state | CRP cover duty on leased parcel, cash-crop breach detected from `field.cropStand` (`transfers-night.ts:338-346`) | source-verified |
| Landlord events mutate persisted state | `renewLeasesOnNoticeDay`, `leaseRentNight`, `crpRentalNight`, `settleDueCropShare` all return replacement state | source-verified |
| Crop-share reaches sale channel with grade/price gates | `cropShareLotPriceCents` → `settledLotPriceCents` → `sellSpotLot` (`lease-engine.ts:150-170, 1329-1348`) | source-verified |
| No lease path bypasses grade/price gates | `settle_crop_share` ignores caller `priceCentsPerUnit`/`landlordSharePct` (`leases.ts:1654-1666`); flex uses engine revenue/cycle | source-verified |
| Catalog events have no landlord entries | `catalog/data/events/events.json` has no `landlord`/`lease`/`rent_call` event id; landlord triggers are Night notices/deadlines instead | source-verified |
| **Owner gate / lessor id missing on two paths** | `lease_pasture`, `bid_on_land_auction` | source-verified |

## Complete trace

- **Public tool/action and schema:** as stage 10 gate table; `get_land_auctions` returns lots, renegotiations, window codes.
- **Registration/availability predicate:** `landAuctionsToolEntries` orders 106-108.5; leases entries 28-31; `M/A/E` and `'*'`.
- **Handler:** auction settlement, lease creation, NF settlement scheduling.
- **Engine mutation:** `state.leases`, `state.land`, `state.fields`, `state.landAuctions`, `state.ledger`, `state.programsState`.
- **Scheduler/Night caller:** `createFinanceSystem` ordered passes; `advanceFinancialLifecycles`.
- **Persisted state and invariants:** unique lease ids and active parcel/field leases (`invariants.ts:1418-1433`), rent installments (`:1453-1477`).
- **Observation/alert:** deadline wall, notices, `get_lease_status` settlements.
- **Ledger/NAV settlement:** land/lease rent NAV buckets; `sellSpotLot` credits `crop_sales` only for delivered bushels.
- **Exact source symbols:** `fieldForParcel`, `settleLeaseAuction`, `renewLeasesOnNoticeDay`, `crpRentalNight`, `cropShareLotPriceCents`.

## Open findings

LL-09 (Medium). LL-08 (Medium, cross-ref) affects the conservation seam described here.

Runtime behavior was not re-probed; wiring is source-verified.
