# Stage 1 — Identity, catalog and discovery

**Verdict: Partially functional (source-derived; runtime not re-probed).**
The parcel identity, catalog load and feature publication are present and state-derived. Two identity-side gaps remain: the opening lease does not carry the catalog per-acre rent (it is scaled by 0.12), and `shed`/`hopper` features have no live economic reader or per-parcel asset loop.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| One catalog entry `home_place_40` (40 ac, B, home_yard/shed/hopper, starting_lease, rent 22,500¢/ac, purchase null) | `src/farmbench/catalog/data/parcels.json:8-17` | source-verified |
| Catalog schema validates features, rent, sale price, unique ids and exactly one starting lease | `src/farmbench/catalog/parcels.ts:10-134` (`ParcelFeatureSchema`, `ParcelSchema`, `parseParcelCatalog`) | source-verified |
| Opening state loads the starting lease | `src/farmbench/engine/scenario.ts:526-552` (`buildStartingState` calls `createLeaseAgreement` with `leaseId: lease.id`) | source-verified |
| `LandParcelState` carries acres/soilClass/tenure/annualRentCents/marketValueCents/mortgageBalanceCents | `src/farmbench/engine/state/land-state.ts:17-25` | source-verified |
| Opening field carries parcel features | `src/farmbench/engine/scenario.ts:699-712` (`parcelFeatures: [...lease.features]`) | source-verified |
| `get_field_status` exposes features (catalog fallback) | `src/farmbench/tools/registry/observability.ts:543-546, 633-647` | source-verified |
| `get_land_auctions` exposes soil class and features for the home-place rent lot | `src/farmbench/tools/registry/land-auctions.ts:148-270` (`parcelFeatures: [...parcel.features]`) | source-verified |
| Rent and soil class are state-derived, not caller labels | `src/farmbench/tools/registry/leases.ts:169-201` (`catalogLeaseRentPerAcreCents`); `land-auctions.ts:120-141`; `bid_on_land_auction` reads `parcel.soil_class` | source-verified |
| Opening lease rent actually posted | `scenario.ts:543-548`: `22500 × 40 × 0.12 = 108,000c` (2,700¢/ac), not 22,500¢/ac | source-verified |
| `shed`/`hopper` features have a live reader | Only catalog schema and display lists; `home_yard` is read by `water-rights.ts:185-194` and `scenario.ts:436-438`; `shed`/`hopper` have no economic reader | source-verified |
| Newly acquired field carries parcel features | `create_lease` (`leases.ts:585-611`), non-buyout `buy_land` (`leases.ts:1145-1167`), `bid_on_land_auction` (`land-auctions.ts:37-54`, `556-566`) omit `parcelFeatures` | source-verified |

## Trace

| Element | Home-place-40 value |
|---|---|
| Public read | `get_field_status` (`observe`, phase `*`, readOnly, order 1.5) and `get_land_auctions` (`leases`, phase `*`, order 106) |
| Same-source catalog | `parcels.json#home_place_40` |
| State record | `LandParcelState { parcelId, acres:40, soilClass:'B', tenure:'leased', annualRentCents:108000 }` |
| Field record | `FieldState { id:'F-001', parcelId:'home_place_40', acres:40, soilClass:'B', parcelFeatures:['home_yard','shed','hopper'] }` |
| Persisted state | `state.land.parcels`, `state.leases.agreements`, `state.fields` |
| Invariants | ids unique for parcel/lease (`invariants.ts:1452,1475`); leased parcel cannot carry mortgage (`invariants.ts:1845`) |
| Observation | `get_field_status` emits `soilClass`, `parcelFeatures`; `get_land_auctions` emits `soilClass`, `parcelFeatures` for the rent lot |
| Ledger/NAV | Leased parcel contributes no `land` asset; contracted rent feeds `contractedLeaseRentCents` / `leaseRent` (`scoring.ts:1646-1663`) |

## Findings

- **HP-06 (Medium): opening rent is 2,700¢/ac but the catalog and prompt say 22,500¢/ac.** `STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12` (`scenario.ts:81-86, 543-548`) turns the catalog rent into 108,000c/year; the same parcel re-leases at 22,500¢/ac through `create_lease` and the day-250 rent lot advertises 28,000¢/ac. This makes the rent identity inconsistent across acquisition paths. Fix: apply the catalog rent directly or publish the opening discount as an explicit, observable lease term and make `create_lease` use the same authority. Regression: opening lease `annualRentCents === 22500 × 40` (or explicitly documented and echoed); a sold-and-released home place re-lease matches the opening quote.
- **HP-07 (Low/Medium): `shed` and `hopper` are display-only labels.** `home_yard` gates the farmstead well (`water-rights.ts:185-194`) and setbacks; `shed`/`hopper` have no live reader, and the opening machine shed / grain bin are global structures untied to the parcel. The persona can observe the features but cannot work or improve the parcel's yard/hopper ground. Fix: derive per-parcel yard/hopper assets or upgrades from the feature list, or explicitly scope them as opening-farm structures in docs and observation. Regression: a newly acquired parcel with `hopper` exposes a hopper storage link and the opening home place links to the matching structure.
- **HP-04 (High): newly acquired fields omit `parcelFeatures`.** See stage 8 for the water-rights consequence. Fix: copy `parcel.features` into every field-creating handler.
