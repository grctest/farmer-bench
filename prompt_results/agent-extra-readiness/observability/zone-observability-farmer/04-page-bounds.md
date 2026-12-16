# Stage 4 - Page bounds

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `OBS_PAGE_MAX = 25` (`src/farmbench/engine/zone-observability.ts`, line 16).
- `paginate` (zone-observability.ts:41-62) coerces the cursor to 0 if it is not a non-negative safe integer, clamps the limit to `[1, OBS_PAGE_MAX]` (defaulting to the max when invalid), slices `[cursor, cursor+limit)`, and sets `nextCursor` only when more rows remain.
- `pagingError` (64-81) rejects a non-integer/negative cursor, a non-positive limit with `VALIDATION_ERROR`, and a limit above the cap with `OBS_ERRORS.batchTooLarge`; handlers such as `get_grid_status` map that to `BATCH_TOO_LARGE` with a reason (`lat.md/tool-plumbing.md#get_grid_status entry`).
- `total` and `limit` are returned with the rows, so the agent can see the full size.

## What is broken or missing

- Cursor beyond the end silently returns an empty page (nextCursor null) rather than an explicit "past end" code.
- The cursor is an offset, not a stable key (stage 5).

## Fix

- Return `ZONE_PAGE_PAST_END` (or set `total` comparison in data) when `cursor >= total && total > 0`, and document offset semantics in the schema.
