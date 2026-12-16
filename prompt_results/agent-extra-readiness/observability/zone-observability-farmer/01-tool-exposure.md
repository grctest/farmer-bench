# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Paged zone/grid/herd reads are registered in their domains: `get_grid_status` (order 1.7, read-only, `src/farmbench/tools/registry/grid.ts#gridToolEntries`), `get_zone_detail` (`src/farmbench/tools/registry/observability.ts`), `get_field_status`, `get_herd_status` (`src/farmbench/tools/registry/foundation.ts#foundationToolEntries` and livestock), plus `get_notices`/`get_work_orders` with cursor/limit caps in `src/farmbench/tools/registry/observe.ts`.
- They are dispatcher-routed and callable in every phase (`'*'` for read-only entries), so a fixed-seed run can page them.
- Each is a thin handler over an engine reader, with the paging contract in `src/farmbench/engine/zone-observability.ts#paginate`.

## What is broken or missing

- Not every paged read uses the shared `paginate`: some tools implement their own cursor (grid's `readCursorLimit`, herd movement pages). The limit/cap semantics can differ per tool even though the error codes are shared.
- The agent cannot discover the page size cap from the tool schemas (it must learn from `BATCH_TOO_LARGE`).

## Fix

- Route all paged reads through `paginate`/`pagingError`, and publish `limit`/`maxLimit` in each schema description.
