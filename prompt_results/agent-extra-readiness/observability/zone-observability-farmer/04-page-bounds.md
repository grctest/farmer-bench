# Stage 4 — Page bounds

## Question

Confirm `OBS_PAGE_MAX` caps page size and `paginate` validates limit and cursor.

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers` says `[[src/farmbench/engine/zone-observability.ts#paginate]]` "pages large readers." The observability registry header (`observability.ts:1-8`) states "All lists paginate with cursor/limit capped at 25 items." `lat.md/tool-domains.md#Schema fallbacks` and `lat.md/runner-internals.md#Guards, limits, and validation` say validation happens at the boundary before handlers.

## What works

- `OBS_PAGE_MAX = 25` (`zone-observability.ts:14`) is the single cap. Every paged tool consumes `pagingError` then `paginate`: `getFieldStatus:102-118`, `getZoneDetail:234-245`, `getGridStatus:402-413`, `getNavBreakdown:800-811`, `getZoneAlerts:884-895`, `milkTest:975-986`. `--seed 1` tool probe: `get_zone_alerts {limit: 26}` → `BATCH_TOO_LARGE`, `{cursor: -1}` → `VALIDATION_ERROR`, `{cursor: '25'}` → `VALIDATION_ERROR`.
- `pagingError` (`zone-observability.ts:61-78`) rejects non-number/unsafe-integer/negative cursors and non-positive/unsafe/oversized limits; probe: `pagingError(0,26) → BATCH_TOO_LARGE`, `pagingError(-1,25) → VALIDATION_ERROR`, `pagingError('0',25) → VALIDATION_ERROR`, `pagingError(0,0) → VALIDATION_ERROR`.
- `paginate`'s cursor math is correct for valid input: `slice(cursor, cursor+limit)`, `nextCursor = cursor + rows.length < total ? cursor + rows.length : null`. Probe: 60 rows at limit 25 → pages of 25/25/10 with cursors 25/50/null and `total: 60`.
- Cap enforcement is observable at the tool boundary, not just in prose: the `BATCH_TOO_LARGE` result carries `reason: "limit must be <= 25 items per call"`.

## What is broken or missing for an AI agent

- **`paginate` itself does not validate — it silently rebases.** `zone-observability.ts:42-47` converts an invalid cursor to `0` and clamps any positive limit with `Math.min(limit, OBS_PAGE_MAX)`. Probe: `paginate(rows60, 0, 100).limit === 25`, `paginate(rows60, -5, 3).rows[0] === 'cell-00'`, `paginate(rows60, '25', 3).rows[0] === 'cell-00'`. Only the separate `pagingError` guard in each tool prevents this; any future caller of the exported pure helper that omits the guard silently restarts from page 0 (a duplicate/drop hazard under retries).
- **The error text for all three invalid cases is identical.** `getZoneAlerts` returns `reason: "cursor/limit invalid or limit > 25"` for `BATCH_TOO_LARGE`, `VALIDATION_ERROR`, and string cursors alike (the tool code maps only the batch case). An agent cannot tell whether to lower the limit or fix the cursor type without guessing.
- **`readCursorLimit` silently prefers `cursor` over `offset`.** `observability.ts:55-68`: if both are supplied with different values, `pagingError` validates `cursor ?? offset` (so `offset` is unvalidated) while `readCursorLimit` uses `cursor`. No conflict error is emitted.

## Fix

1. Make `paginate` call `pagingError` internally (or throw on invalid input) so the cap/validation invariant holds for every caller, not only guarded tools.
2. Return distinct `reason` strings keyed by the actual error code (`limit > 25`, `cursor must be non-negative safe integer`, etc.).
3. Reject simultaneous `cursor` and `offset` with conflicting values at `readCursorLimit`.

## Evidence citations

`src/farmbench/engine/zone-observability.ts#OBS_PAGE_MAX:14`, `#paginate:37-58`, `#pagingError:61-78`; `src/farmbench/tools/registry/observability.ts#readCursorLimit:55-68`, `#getZoneAlerts:884-895`; `--seed 1` probe fields: `paginate 60/25 pages`, `pagingError …`, `paginate clamps …`, `tool get_zone_alerts limit26/cursor-1/cursorString`.
