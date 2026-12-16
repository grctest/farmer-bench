# Stage 1 — Identity, catalog and discovery (`irrigated_120`)

Verdict: **Fully functional** [source-verified].

- `parcels.json`: 120 acres, soil class A+, feature `irrigation_pivot`, no starting lease, purchase 680,000¢/acre.
- `get_field_status` publishes A+ class and pivot feature; `parcelSupportsIrrigation(features)` is true from the catalog feature; `get_land_auctions` lists it.
- Price/soil are catalog-derived.
- Trace: `parcels.json` → `observability.ts:540` → `water-rights.ts#parcelSupportsIrrigation`.
