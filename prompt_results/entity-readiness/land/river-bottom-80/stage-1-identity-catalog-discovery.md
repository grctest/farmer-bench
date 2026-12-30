# Stage 1 — Identity, catalog and discovery

## Scope

The parcel id is `river_bottom_80` (80 acres, soil class A, acquirable/leased, 520,000¢/acre, feature `flood_risk`). Verify catalog loading, `LandParcelState`, and that `get_field_status`/`get_land_auctions` expose the flood-risk flag and high-value A ground with state-derived prices.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Identity | Single catalog row: id `river_bottom_80`, 80 ac, `soil_class: "A"`, `features: ["flood_risk"]`, `starting_lease: false`, `purchase_price_cents_per_acre: 520000`, `annual_rent_cents_per_acre: null` | `src/farmbench/catalog/data/parcels.json` lines 18–28 | source-verified |
| Catalog load | `loadParcelCatalog` reads `data/parcels.json` and calls `parseParcelCatalog` (schema + duplicate-id + starting-lease checks) | `catalog/parcels.ts#loadParcelCatalog`, `#parseParcelCatalog` | source-verified |
| Parcel state shape | `LandParcelState` carries `parcelId`, `acres`, `soilClass`, `tenure: 'owned'\|'leased'`, `annualRentCents`, optional `marketValueCents`, `mortgageBalanceCents` | `engine/state/land-state.ts#LandParcelState` | source-verified |
| Field discovery/read | `get_field_status` (domain `observe`, phase `*`) publishes `soilClass`, `parcelFeatures`, `floodRisk: true`, `floodRiskNote`, `trafficabilityReason`, `soil`, `drainage`, `fieldWaterBudget`, etc. It resolves features from the catalog parcel with a fallback to `field.parcelFeatures` | `tools/registry/observability.ts#get_field_status` (order 1.6, ~line 504, features at 634–645) | source-verified |
| Auction read | `get_land_auctions` (domain `leases`, phase `*`) adds `soilClass`, `parcelFeatures`, `floodRisk: true` to each lot and exposes `auction_river_bottom_rent` | `tools/registry/land-auctions.ts#get_land_auctions` (line 148, features at 262–268) | source-verified |
| Price/soil are state-derived | Buy uses `parcel.purchase_price_cents_per_acre * acres`; sale uses `held.marketValueCents` / catalog price; `soilClass` comes from catalog `soil_class` | `leases.ts#buy_land`/`sell_land`; `parcel-transfers.ts` | source-verified |
| Opening state | `river_bottom_80` is NOT in the default opening state (only `home_place_40` has `starting_lease: true`) | `engine/scenario.ts#buildStartingState` | source-verified |

## Trace

- **Public tools/schema**: `get_field_status` (`fieldId`/`field_id`, `field_ids`/`fieldIds`, `include_zones`, paging), `get_land_auctions` (no required args). Both registered through `TOOL_REGISTRY` and exported by `exportToolSchemas()`.
- **Availability**: phase `*`; gated only by `isAgentAdmitted` and domain prerequisites (`get_field_status` in `observe`; `get_land_auctions` in `leases`).
- **Handler**: `get_field_status` reads `state.fields`, finds the catalog parcel, and returns the row; `get_land_auctions` builds catalog lots from `state.landAuctions` or the auction catalog.
- **Engine mutation**: none (read-only).
- **Scheduler/Night**: none.
- **Persisted state**: parcel/field only exists after acquisition (stage 2). No state change from reads.
- **Observation/Alert**: flood risk is surfaced directly on the field row; the agent sees `floodRisk: true` and the note.
- **Ledger/NAV**: none at this stage.
- **Defect link**: the `field.parcelFeatures` fallback is absent on acquired fields (RB-01, stage 2), though `get_field_status` hides that by reading the catalog.

## Status

**Pass, with caveat.** Identity, catalog loading, state shape, and read discovery verified in source. The flood flag is observable through both reads. `river_bottom_80` must be acquired before it can be queried as a field; it is absent from the default opening state. Runtime not re-probed.
