# Verification - tile drainage installation

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.tiling = 12000`, `PEAK_WEEK.tiling = 38`, `BASE_POOL_CREW_DAYS.tiling = 12`, 3-week spread, 25% cancellation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: tiling branches (323, 531, 571, 1044) and the ledger `tileInstalled ? 'structures' : 'contractor_expense'` at ~1085.
- Installed tile is field state consumed by the drainage/trafficability systems (shared with the tile-drainage-farmer audit).

## Not verified

- Runtime dispatch, blowout/outlet maintenance interaction and reputation deltas.
- Any economic outcome (no probe).
