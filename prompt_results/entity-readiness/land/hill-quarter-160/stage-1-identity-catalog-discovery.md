# Stage 1 — Identity, catalog and discovery (`hill_quarter_160`)

Verdict: **Fully functional** [source-verified].

- `parcels.json`: 160 acres, soil class C, no features, no starting lease, purchase 340,000¢/acre, provenance estimate/low.
- `LandParcelState` carries acres/soilClass/tenure/rent/market value/mortgage; `get_field_status` and `get_land_auctions` expose the C class and erosion context.
- Price and soil class are catalog/state-derived, not caller labels.
- Trace: `parcels.json` → `parseParcelCatalog` → `observability.ts:540`.
