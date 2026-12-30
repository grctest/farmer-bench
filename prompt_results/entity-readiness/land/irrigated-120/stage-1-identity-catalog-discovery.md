# Stage 1 — Identity, catalog and discovery

## Scope

Verify the parcel id `irrigated_120` (120 acres, soil class `A+`, acquirable, 680,000¢/acre,
feature `irrigation_pivot`), that `parseParcelCatalog` loads `parcels.json` and the parcel loads
once, that `LandParcelState` carries acres/soilClass/tenure/annualRentCents/marketValueCents/
mortgageBalanceCents, and that `get_field_status` and `get_land_auctions` expose the A+ class and
pivot feature. Every price and soil class must be state/catalog-derived, not a caller label.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed (one registry entry / phase / provider-visible) | pass | `tools/registry.ts#TOOL_REGISTRY`; `#providerVisibleTools` (1006); `get_field_status` order 1.5 phase `*` (`tools/registry/observability.ts`); `get_land_auctions` order 106 phase `*` (`tools/registry/land-auctions.ts`) | source-verified |
| Catalog record | pass | `catalog/data/parcels.json` → `irrigated_120` (120 ac, `soil_class: "A+"`, `features: ["irrigation_pivot"]`, `purchase_price_cents_per_acre: 680000`, `annual_rent_cents_per_acre: null`, `starting_lease: false`) | committed-artifact |
| Single load / unique id | pass | `catalog/parcels.ts#parseParcelCatalog` (113) rejects duplicate ids and enforces one starting lease; `catalog/loader.ts#loadParcelCatalog` call at 279; `assertParcelReferences` (loader 565) | source-verified |
| Auction listing | pass | `catalog/data/land-auctions/auctions.json` → `auction_irrigated_rent` (parcel `irrigated_120`, kind `rent`, opens 250, closes 265); `loader.ts` `assertLandAuctionReferences` | committed-artifact |
| State shape | pass | `engine/state/land-state.ts#LandParcelState` (parcelId, acres, soilClass, tenure `owned|leased`, annualRentCents, optional marketValueCents / mortgageBalanceCents); re-exported by `state/types.ts` | source-verified |
| Opening state does **not** include `irrigated_120` | pass | `engine/scenario.ts#buildStartingState` (519) builds only the `starting_lease` parcel (home_place_40); the opening field is `F-001` with `parcelFeatures: [...lease.features]` (708) | source-verified |
| `get_field_status` exposes class + pivot | pass | `observability.ts#getFieldStatus` returns `soilClass: field.soilClass` and `parcelFeatures` from `catalogParcel?.features ?? field.parcelFeatures` (546, 623, 628–648) | source-verified |
| `get_land_auctions` exposes class + pivot | pass | `land-auctions.ts#get_land_auctions` sets `soilClass: parcel.soil_class` and `parcelFeatures: [...parcel.features]` (259–268), plus `floodRisk`/`programEligible` flags | source-verified |
| Prices / class are derived | pass | `buy_land` reads `parcel.purchase_price_cents_per_acre`; `create_lease` derives rent through `catalogLeaseRentPerAcreCents`; `bid_on_land_auction` gates on `engineReserveCentsPerAcre`; `get_field_status` reads `field.soilClass`, not a caller field | source-verified |
| Caller cannot set soil class or price | pass | `buy_land` has no price/class arg (`inputSchema`: parcelId, financed, amountCents, dry_run); `sell_land` ignores `salePriceCents`/`costBasisCents` and echoes `ignoredArgs` | source-verified |
| Acquired field retains identity | **defect** | acquisition paths (`leases.ts#buy_land`, `leases.ts#create_lease`, `land-auctions.ts#fieldForParcel`) create fields without `parcelFeatures` — see **IR-01**; no `stoneLoad` — see **IR-06** | source-verified |

## Trace

- **Public tools**: `get_field_status` (observe), `get_land_auctions` (leases), `get_fields` (observe).
- **Handler → state**: `get_field_status` maps `state.fields`; `get_land_auctions` maps
  `state.landAuctions.lots` merged with the catalog auction list.
- **Engine mutation**: none on read (`get_field_status` is a read-only projection; `ensureFieldWater`
  is invoked inside the water-budget read without persisting — `observe-alerts.ts` 4220).
- **Scheduler / Night**: n/a for reads.
- **Persisted**: `state.land.parcels[].{parcelId,acres,soilClass,tenure,annualRentCents,marketValueCents}`;
  `state.fields[].{parcelId,acres,soilClass,parcelFeatures,stoneLoad}`.
- **Observation**: `buildObservation` publishes the whole parcel catalog (`observe.ts` 6419–6435)
  with `soilClass`, `features`, `startingLease`, rent and purchase price.
- **Ledger / NAV**: `setPrice` is not accepted; NAV uses `parcel.marketValueCents` for owned parcels
  and contracted rent for leased ones (`scoring.ts#landMarketValueCents` 1623, `#contractedLeaseRentCents` 1638).
- **Exact symbols**: `catalog/parcels.ts#parseParcelCatalog`, `#loadParcelCatalog`;
  `engine/state/land-state.ts#LandParcelState`; `tools/registry/observability.ts#getFieldStatus`;
  `tools/registry/land-auctions.ts#get_land_auctions`.

## Status

**Present in source; partially effective.** The catalog identity, A+ class, pivot feature and 680,000¢/acre
price are single-sourced and surfaced by both discovery tools. The identity degrades the moment the
parcel is acquired through `buy_land` / `create_lease` / a won auction: the new field does not copy
`parcelFeatures` (IR-01) or `stoneLoad` (IR-06). Runtime not re-probed.
