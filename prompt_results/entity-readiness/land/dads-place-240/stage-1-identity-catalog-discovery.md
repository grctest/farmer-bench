# Stage 1 — Identity, catalog and discovery (`dads_place_240`)

Verdict: **Fully functional** [source-verified].

- `parcels.json`: 240 acres, soil class B+, no features, no starting lease, purchase 790,000¢/acre, provenance estimate/low.
- `LandParcelState` fields present; `get_field_status` and `get_land_auctions` expose the B+ class and high price.
- Trace: `parcels.json` → `parseParcelCatalog` → `observability.ts:540`.
