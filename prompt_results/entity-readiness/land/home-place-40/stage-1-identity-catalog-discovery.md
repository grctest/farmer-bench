# Stage 1 — Identity, catalog and discovery (`home_place_40`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Catalog row | `parcels.json`: 40 acres, soil class B, features `home_yard`/`shed`/`hopper`, `starting_lease: true`, rent 22,500¢/acre, no purchase price, provenance estimate/low | Pass |
| State shape | `LandParcelState` carries `parcelId`, `acres`, `soilClass`, `tenure`, `annualRentCents`, optional `marketValueCents`/`mortgageBalanceCents` | Pass |
| Discovery | `get_field_status` publishes catalog features (falls back to `field.parcelFeatures`), `get_land_auctions` lists parcels | Pass |
| State-derived values | Rent/soil/price come from the catalog row, not a caller label | Pass |

Trace: `src/farmbench/catalog/data/parcels.json` → `parseParcelCatalog` → `src/farmbench/engine/scenario.ts:714` (`parcelFeatures: [...lease.features]`) → `src/farmbench/tools/registry/observability.ts:540`. No finding.
