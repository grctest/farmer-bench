# Stage 4 - Page bounds

Does `OBS_PAGE_MAX` cap page size, and is limit/cursor validated?

## Contract

`src/farmbench/engine/zone-observability.ts:16` publishes
`OBS_PAGE_MAX = 25`; `paginate` (`:39-60`) pages large readers and
`pagingError` (`:63-80`) validates cursor/limit. `lat.md/engine-support.md#Zones and spatial readers`
names `paginate` as the shared pager.

## What the source shows (verified)

- `pagingError` rejects a non-integer/negative cursor and a non-positive
  non-integer limit with `VALIDATION_ERROR`, and a limit above 25 with
  `BATCH_TOO_LARGE` (`:63-80`).
- `paginate` clamps: invalid cursor -> 0, invalid limit -> 25, limit above 25 ->
  `Math.min(limit, OBS_PAGE_MAX)` (`:44-48`). It sanitizes rather than throws.
- Guards are present in `get_field_status` (`observability.ts:512-528`),
  `get_zone_detail` (`:1228-1243`), `get_zone_alerts` (`:1534-1548`),
  `get_nav_breakdown` (`:1459-1467`) and `get_grid_status`
  (`src/farmbench/tools/registry/grid.ts:147-160`), each mapping an over-cap
  limit to `BATCH_TOO_LARGE`.
- `get_herd_status` validates `limit` for `detail != herd`
  (`foundation.ts:1057-1079`) but never validates `cursor`.
- `get_livestock_movements` passes no cap at all: default is 50
  (`foundation.ts:1090-1093`) and `movementPage` clamps to 1..200
  (`src/farmbench/engine/livestock-movements.ts:408-427`,
  `HERD_MOVEMENT_PAGE = 50` at `:56`).
- The published `get_herd_status` schema says `limit` default 25, maximum 25
  (`foundation.ts:159-164`).

## Defects

- **ZO-06 (Medium)** - `get_herd_status({detail:'individual'})` with `limit`
  omitted gets the handler default `ANIMAL_PAGE_LIMIT = 50`
  (`src/farmbench/engine/livestock-cohorts.ts:71`), which the guard then rejects
  with `BATCH_TOO_LARGE`. The schema's advertised default cannot be used.
- **ZO-11 (Low)** - `paginate` silently coerces invalid input instead of
  rejecting it; the herd cursor is unvalidated; the movement ledger bypasses
  `OBS_PAGE_MAX` entirely (default 50, cap 200).
- **ZO-17 (Low)** - the page cap bounds the number of rows, not the payload
  size. A 25-row `get_field_status` page can exceed
  `MAX_TOOL_RESULT_BYTES = 512 KiB` (`src/farmbench/runner/limits.ts:22`), after
  which `boundToolResultData` replaces the page with a truncation envelope
  (`src/farmbench/runner/dispatcher-transcript.ts:253-288`), losing the page.

## Verdict

**Cap enforced on the zone/grid/nav/alert readers; not on every herd reader.**
The default herd-detail limit is a live usability defect.
