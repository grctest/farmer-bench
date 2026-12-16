# Stage 1 — Identity, catalog and discovery (`crp_ready_strip_35`)

Verdict: **Fully functional** [source-verified].

- `parcels.json`: 35 acres, soil class C, feature `program_eligible`, no starting lease, purchase 180,000¢/acre.
- `get_field_status` exposes the program flag and conservation context; `get_land_auctions` lists it; price/soil are catalog-derived.
- Trace: `parcels.json` → `observability.ts:540-612`.
