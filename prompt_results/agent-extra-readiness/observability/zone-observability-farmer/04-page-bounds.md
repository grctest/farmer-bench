# 04 — Page bounds (`OBS_PAGE_MAX`, `paginate`)

**Stage:** confirm `OBS_PAGE_MAX` caps page size and `paginate` validates limit
and cursor.

## Source trace

- [`src/farmbench/engine/zone-observability.ts#OBS_PAGE_MAX`](/workspace/farmer-bench/src/farmbench/engine/zone-observability.ts:24)
  is `25`.
- [`#paginate`](/workspace/farmer-bench/src/farmbench/engine/zone-observability.ts:51)
  is a numeric-offset slicer. An invalid or negative cursor resets to `0` and
  sets `cursorReset: true`; a non-positive limit falls back to 25 and a larger
  limit is clamped with `Math.min(limit, OBS_PAGE_MAX)`. `nextCursor` is the
  first index of the next slice, or `null` at the end.
- [`#pagingError`](/workspace/farmer-bench/src/farmbench/engine/zone-observability.ts:78)
  rejects non-integer/negative cursors and non-positive limits with
  `VALIDATION_ERROR`, and `limit > OBS_PAGE_MAX` with `BATCH_TOO_LARGE`.
- Every live caller (`get_zone_detail`, `get_zone_alerts`, `get_grid_status`,
  `get_herd_status` detail, `get_nav_breakdown`, `get_field_status`,
  `get_inventory`, `get_work_orders`, `get_notices`, `scout_milk`) calls
  `pagingError` before `paginate`.

## What the probe shows

`probes/probe-03-page-bounds-cursor-walk.seed1.ts` (output in
`probes/probe-03-page-bounds-cursor-walk.seed1.out`):

Direct helper results:

| Call | Result |
|---|---|
| `OBS_PAGE_MAX` | `25` |
| `paginate(60 rows, 0, 100).limit` | `25` (clamped) |
| `paginate(60 rows, 0, 0).limit` | `25` (fallback) |
| `paginate([1,2,3], -5, 10)` | rows `[1,2,3]`, `cursorReset: true` |
| `paginate([1,2,3], 10, 10)` | rows `[]`, `cursorReset: true` |
| `pagingError(0, 30)` | `BATCH_TOO_LARGE` |
| `pagingError(0, 0)` / `pagingError(-1, 5)` / `pagingError(1.5, 5)` | `VALIDATION_ERROR` |
| `pagingError(0, 25)` | `null` |

Live `get_zone_detail` calls through the dispatcher:

| Args | Result |
|---|---|
| `limit: 25` | `OK` |
| `limit: 30` | `ok: false`, `code: VALIDATION_ERROR` |
| `limit: 0` | `ok: false`, `code: VALIDATION_ERROR` |
| `cursor: -1` | `ok: false`, `code: VALIDATION_ERROR` |

**Caveat (finding F4, low):** the generated argument schema in
[`src/farmbench/tools/registry.ts`](/workspace/farmer-bench/src/farmbench/tools/registry.ts:460)
clamps read-tool `limit` to `maximum: 25` before the handler runs, so the wire
code for `limit: 30` is `VALIDATION_ERROR`, not the handler's documented
`BATCH_TOO_LARGE`. The bound is still enforced; only the error code differs
from `pagingError`.

## Verdict

**PASS with caveat.** Page size is capped at 25 both in the schema and in
`paginate`; cursor/limit validation is present on every path; invalid cursors
normalise safely with a visible `cursorReset`. The only deviation is the
wire-level error code for an over-size limit.


**Post-fix note (2026-12-31):** resolved — the wire-level `VALIDATION_ERROR` is
the documented schema-boundary contract (`lat.md/tool-plumbing.md`), and the
stale `BATCH_TOO_LARGE` test expectation in
`tests/unit/runner/agent-i-observability.test.ts` now matches it. The handler's
`BATCH_TOO_LARGE` branch stays as the direct-call guard. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).
