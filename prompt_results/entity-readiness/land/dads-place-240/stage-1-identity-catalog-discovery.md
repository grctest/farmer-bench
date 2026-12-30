# Stage 1 — Identity, catalog and discovery

**Verdict: Partially functional (source-derived; runtime not re-probed).**
`dads_place_240` loads once from `parcels.json` with 240 ac, soil class B+, purchase price 790,000¢/ac and no starting lease, and the sale auction lot `auction_dads_place_sale` is discoverable on day 120–135. The price and soil class are state/catalog-derived, not caller labels. Discovery is split: `get_land_auctions` publishes the sale reserve and soil class, but `get_field_status` publishes soil class and soil yet not the parcel acquisition quote (DP-11).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `parseParcelCatalog` validates `parcels.schema_version = 1` and loads `dads_place_240` | `src/farmbench/catalog/parcels.ts:113`; `catalog/data/parcels.json:63` | source-verified |
| Catalog row: 240 ac, `B+`, `starting_lease: false`, `annual_rent_cents_per_acre: null`, `purchase_price_cents_per_acre: 790000`, features `[]` | `parcels.json:63-75` | source-verified |
| `LandParcelState` carries parcelId/acres/soilClass/tenure/annualRentCents/optional marketValueCents/mortgageBalanceCents | `engine/state/land-state.ts:19-26` | source-verified |
| `get_land_auctions` exposes the sale lot with `soilClass`, `reserveCentsPerAcre: 790000`, opening bid 189,500,000, window day 120–135, neighbour preview | `tools/registry/land-auctions.ts:148-320` | source-verified |
| `get_field_status` exposes `soilClass`, `soil`, `trafficable`, `drainage`, `landRightsAdvisory`, parcel features | `tools/registry/observability.ts:504-720` | source-verified |
| Price is engine-derived in `buy_land` (no caller price argument) and `bid_on_land_auction` (caller price args echoed as ignored) | `leases.ts:933-1205`; `land-auctions.ts:329-500` | source-verified |
| `get_field_status` omits the parcel quote/market value | `observability.ts:600-720` | source-verified (DP-11) |
| `get_land_auctions` publishes a rent cap-rate `engineReserveCentsPerAcre` on the sale lot | `land-auctions.ts:242-250` | source-verified (DP-09) |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `get_land_auctions` (leases, phase `*`, order 106), `get_field_status` (observe, phase `*`, order 7), `buy_land` (leases, M/A/E, order 29) |
| Registration | `landAuctionsToolEntries` and `leasesToolEntries` exported through `TOOL_REGISTRY`; no duplicate entry for either parcel id |
| Engine mutation | `buy_land` writes `state.land.parcels` + a new `state.fields[]` entry carrying `soilClass` and `createSoil(soilTextureForClass('B+') = 'loam')` |
| Persisted state | `LandParcelState` with `soilClass: 'B+'` from the catalog, never from the args |
| Observation | `get_field_status`: `soilClass`, soil nutrients, drainage; `observation.assetSales.parcels`: owned `quoteCents`/`basisCents`/`netCashCents` |
| NAV | owned `marketValueCents` via `landMarketValueCents` in `computeNav` |
| Invariants | owned parcel requires `marketValueCents`; leased parcel cannot carry a mortgage (`state/invariants.ts:1839-1848`) |
| Discovery of the auction | `get_land_auctions` merges `catalog.landAuctions.auctions` with `state.landAuctions.lots`; sale lot `auction_dads_place_sale` |

## Findings

- **DP-11 (Low)** — the high purchase price is not on `get_field_status`; it is only on `get_land_auctions` before purchase and `observation.assetSales` after.
- **DP-09 (Low)** — `engineReserveCentsPerAcre` on the sale lot is a rent-cap-rate quote (~25,533¢/ac), not a sale valuation, and the bid gate ignores it.

