# Stage 4 - Page bounds

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## Contract

`lat.md/engine-support.md#Zones and spatial readers` names
`src/farmbench/engine/zone-observability.ts#paginate` as the pager for large
spatial readers, and `lat.md/tool-plumbing.md#get_grid_status entry` documents
the 25-row grid cap. `src/farmbench/engine/zone-observability.ts#OBS_PAGE_MAX`
(16) is the published maximum items per paginated observability call.
`#paginate` (41-62) is expected to cap page size and `#pagingError` (65-82) to
validate cursor and limit before a handler pages.

## What works

- `paginate` caps: `safeLimit = min(limit, OBS_PAGE_MAX)` when the limit is a
  positive safe integer, else the 25 default (47-50). A page can never exceed
  25 rows.
- `pagingError` rejects a non-number, non-safe-integer or negative cursor, a
  non-number, non-safe-integer or non-positive limit, and any limit above 25
  (`BATCH_TOO_LARGE`) (65-82).
- Every live tool that calls the zone-observability `paginate` validates first:
  `src/farmbench/tools/registry/observe.ts#optionalPage` (141-155),
  `src/farmbench/tools/registry/observability.ts#getFieldStatus` (506-521),
  `#getZoneDetail` (1232-1243), `#getNavBreakdown` (1458-1469),
  `#getZoneAlerts` (1534-1545), `#milkTest` (1625-1636), and
  `src/farmbench/tools/registry/grid.ts#get_grid_status` (147-158).
- Over-limit is refused, never silently truncated, so a walker cannot mistake a
  capped page for the end of the set.

## What is broken or missing

- **ZO-M4 (Medium): schemas advertise limits the handler rejects.**
  `get_fields`, `get_inventory`, `get_work_orders` and `get_notices`
  hand-write `limit.maximum: 200` (`observe.ts:373-380, 428-435, 457-464,
  482-489`) while `#optionalPage` enforces 25. `get_zone_detail`,
  `get_zone_alerts` and `get_grid_status` have generated schemas where `limit`
  is an unbounded `number` (`src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`
  via `NUMERIC_TOOL_ARGS` + `input-schema-fallbacks.json`). A schema-valid call
  for 200 rows fails at the handler.
- **ZO-L1 (Low): `paginate` itself does not validate.** An invalid cursor is
  silently coerced to 0 and an invalid limit to 25 (46-50). Every current tool
  guards first, but a new caller that pages directly would restart the walk and
  re-deliver page 0. The helper is exported and published as the paging seam.
- **ZO-H1 (High): the herd pager is a second implementation.** `get_herd_status`
  uses `src/farmbench/engine/livestock-cohorts.ts#paginate` (810-825), which
  clamps limit to `min(500, ...)` rather than `OBS_PAGE_MAX`, while its handler
  guard rejects detail limits above 25. Its default is 50, so the default call
  fails (see [01-tool-exposure.md](01-tool-exposure.md)).

## Fix

- Set `maximum: 25` on the four hand-written observe schemas (or raise
  `OBS_PAGE_MAX` deliberately), and give the generated zone/grid/alert schemas
  the same bound through `TYPED_TOOL_ARGS`/`REQUIRED_TOOL_ARGS`.
- Make `paginate` reject invalid cursor/limit (return a typed error) instead of
  normalising them, so the only lenient path is an explicit caller choice.
- Default the herd detail limit to 25 or route it through the shared
  `OBS_PAGE_MAX` contract.
