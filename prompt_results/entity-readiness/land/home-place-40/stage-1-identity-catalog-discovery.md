# Stage 1 — Identity, catalog and discovery (`home_place_40`)

Verdict: **Fully functional** (two Low drift findings, HP40-10/HP40-11, that do not affect identity). Evidence class: **source-verified** and **committed-artifact** (the catalog JSON is a committed file). Runtime **not re-probed** (seed 1, standard opening, 365-day horizon recorded for reasoning only).

## What the parcel is

| Fact | Source | Evidence |
|---|---|---|
| `id: home_place_40`, 40 acres, `soil_class: B`, features `[home_yard, shed, hopper]` | `src/farmbench/catalog/data/parcels.json` | committed-artifact |
| `starting_lease: true`, `annual_rent_cents_per_acre: 22500`, `purchase_price_cents_per_acre: null` | same | committed-artifact |
| Loads exactly once; duplicate ids rejected | `src/farmbench/catalog/parcels.ts#parseParcelCatalog` | source-verified |
| Exactly one starting lease, exactly 40 acres, rent required for it | `parseParcelCatalog`, `src/farmbench/catalog/loader.ts#assertParcelReferences` | source-verified |
| `LandParcelState` carries `parcelId, acres, soilClass, tenure, annualRentCents, marketValueCents?, mortgageBalanceCents?` | `src/farmbench/engine/state/land-state.ts#LandParcelState` | source-verified |
| Opening creates one parcel row (`tenure: 'leased'`) and one field `F-001` bound to it | `src/farmbench/engine/scenario.ts#buildStartingState` | source-verified |

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status` (`observe`, order 1.5, phase `*`) | no `available` predicate; always visible | `getFieldStatus` | none (read-only) | reads `fields[].soilClass`, `fields[].soil` | publishes `parcelFeatures: ['home_yard','shed','hopper']`, `soilClass`, soil water/N/P/K/pH | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Exposed | `get_land_auctions` (`leases`, order 106, phase `*`) | always visible | inline handler | none | reads catalog parcels + `state.landAuctions` | publishes `auction_home_place_rent` with `parcelFeatures`, `soilClass`, rent/reserve fields | none | `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` | source-verified |
| Reachable | opening state | parcel and field exist on day 1 | — | — | `assertStateInvariants` passes in `buildStartingState` | field `F-001` is the only field | opening NAV via `computeNav` | `scenario.ts#buildStartingState` | source-verified |
| Executed/Effective | reads | no hidden caller input: soil class and rent come from catalog/state, never from tool args | — | — | `field.soilClass` and `land.parcels[].soilClass` both derive from the catalog row | same values on every read | — | `catalog/parcels.ts#parseParcelCatalog` | source-verified |

## Trace

`parcels.json` → `loadParcelCatalog`/`parseParcelCatalog` → catalog bundle → `buildStartingState` reads the single `starting_lease` row, requires its published rent, builds `LeaseAgreement` via `createLeaseAgreement`, one `LandParcelState` (`tenure: 'leased'`) and one `FieldState` `F-001` carrying `parcelFeatures` from the catalog. `get_field_status` re-reads the catalog feature list (falling back to `field.parcelFeatures`) and publishes it; `get_land_auctions` publishes the same feature list on the home-place rent lot.

## Findings

- **HP40-10 (Low)** `listing_policy.weekly_additions` is validated in the schema (`catalog/parcels.ts`) but never read anywhere in `src/`; the catalog advertises dynamic weekly listings that do not exist.
- **HP40-11 (Low)** Of the three opening features only `home_yard` has an engine reader (`src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation`). `shed` and `hopper` are published labels only; the opening `machine_shed` and `grain_bin_hopper` structures are not bound to the parcel features.

No identity or discovery defect: the parcel loads once, with the right acres, soil class, tenure and rent, and the features are provider-visible.
