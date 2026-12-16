# Stage 1 — Identity, catalog and discovery (`river_bottom_80`)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Catalog row | `parcels.json`: 80 acres, soil class A, feature `flood_risk`, no starting lease, rent null, purchase 520,000¢/acre | Pass |
| State shape | `LandParcelState` carries acres/soilClass/tenure/rent/market value/mortgage | Pass |
| Discovery | `get_field_status` publishes the flood flag from the catalog (or `field.parcelFeatures`); `get_land_auctions` lists it | Pass |
| State-derived | Price/soil come from the catalog row, not a caller label | Pass |

Trace: `parcels.json` → `parseParcelCatalog` → `observability.ts:540` feature fallback. No finding.
