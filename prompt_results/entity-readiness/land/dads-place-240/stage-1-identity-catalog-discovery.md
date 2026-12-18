# Stage 1 — Identity, catalog and discovery (`dads_place_240`)

**Claim audited**: the parcel id `dads_place_240` (240 acres, B+, acquirable/leased, 790,000¢/acre) loads once; `LandParcelState` carries the required fields; `get_field_status` and `get_land_auctions` expose price, B+ soil and expansion value; all values are state-derived, not caller labels.

**Stage verdict**: **Fully functional** (with a latent, non-material-for-this-parcel note recorded as F-03).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Parcel row loads with 240 ac / B+ / 790,000¢/ac | `catalog/data/parcels.json` (`parcels[5]`, id `dads_place_240`, `acres: 240`, `soil_class: "B+"`, `purchase_price_cents_per_acre: 790000`, `annual_rent_cents_per_acre: null`, `features: []`, `starting_lease: false`) | source-verified | Pass |
| Parser validates rows | `catalog/parcels.ts#parseParcelCatalog` (closed soil classes A+/A/B+/B/C, 40-ac starting-lease sum) | source-verified | Pass |
| State shape | `engine/state/land-state.ts#LandParcelState` — `parcelId, acres, soilClass, tenure ('leased'|'owned'), annualRentCents, marketValueCents?, mortgageBalanceCents?` | source-verified | Pass |
| Field shape | `engine/state/field-state.ts#FieldState` — `parcelId, acres, soilClass, parcelFeatures?, soil, drainage?` | source-verified | Pass |
| Field-status read | `tools/registry/observability.ts#observabilityToolEntries` → `get_field_status` (order 1.5, domain observability, phase `*`, non-placeholder) emits `soilClass`, `soil{texture,OM,N,P,K,pH}`, `parcelFeatures` from `catalogParcel?.features ?? field.parcelFeatures`, drainage and advisory land quotes | source-verified | Pass |
| Auction read | `tools/registry/land-auctions.ts#landAuctionsToolEntries` → `get_land_auctions` (order 106, domain leases, phase `*`) emits `soilClass`, `parcelFeatures`, `reserveCentsPerAcre`, `engineReserveCentsPerAcre`, `daysUntilClose`, neighbour preview | source-verified | Pass |
| Price/soil are state-derived | `engineReserveCentsPerAcre` → `lease-engine.ts#leaseAuctionReserveCentsPerAcre(purchasePrice, soilClass, cycle)`; `get_field_status` reads `field.soilClass` and catalog `parcel.features` | source-verified | Pass |
| No duplicate/shadow registration | `tools/registry.ts#TOOL_BY_NAME` throws on duplicate names; each named tool appears once in `src/farmbench/tools/` | source-verified | Pass |

## Full trace

- **Public tools / schemas**: `get_field_status` accepts `fieldId`/`field_id`/`fieldIds`/`field_ids` plus paging/detail keys (read-only, narrowed provider schema). `get_land_auctions` is a phase-`*` read returning catalog + recorded lots.
- **Registration / availability**: both assembled from ordered per-domain entries into `TOOL_REGISTRY`; `providerVisibleTools()` excludes only `placeholder === true` entries; neither is a placeholder; `availableToolsForState` keeps phase-`*` reads in all five windows.
- **Handler → engine**: `get_field_status` resolves `catalogParcel` by `field.parcelId` and reads `field.soilClass`, `field.soil`, `field.drainage`; `get_land_auctions` resolves `parcel` by `lot.parcelId` and calls `leaseAuctionReserveCentsPerAcre` with the catalog price/soil class and `commodityCycleIndex(state.market)`.
- **Persistence / invariants**: opening fields carry `parcelFeatures: [...lease.features]` from `scenario.ts` (line 714); parcel identity is guarded by `assertLand` (owned ⇒ market value present; leased ⇒ no mortgage) — see F-02 for the missing parity checks.
- **Observation / settlement**: reads only; no ledger write. Capital value reaches NAV through `scoring.ts#landMarketValueCents` when tenure is owned.
- **Evidence class**: source-verified for every row above.

## Notes

- Price and B+ soil are catalog/state-derived; no caller-supplied price or soil-class label is accepted by either read.
- `get_field_status` does **not** echo the parcel's purchase price or market value on a field row; the price/expansion signal is published by `get_land_auctions` (`reserveCentsPerAcre`, `engineReserveCentsPerAcre`) and, for an owned parcel, by `get_nav_breakdown` (`nav.land`). Together they disclose the high price and B+ ground; no hidden label was found.
- **F-03 (latent)**: the field objects created by `buy_land`, `create_lease` and the auction sale path omit `parcelFeatures`. For `dads_place_240` the catalog `features` array is empty, so this omission has **no material effect on this entity**; it is recorded as a Low localized drift, not a functional blocker.
