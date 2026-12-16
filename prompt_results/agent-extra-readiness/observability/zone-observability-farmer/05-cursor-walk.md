# Stage 5 - Cursor walk

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- For a fixed row array, offset pagination is exact: page k returns
  `rows[k*limit .. k*limit+limit)` and `nextCursor = cursor + sliced.length`
  (zone-observability.ts:51-55), so walking from 0 visits every row exactly once
  and terminates when `nextCursor === null`.
- The limit is clamped consistently on every page, so a caller asking 100 gets
  the same 25-row pages as one asking 25.
- No row is dropped at a page boundary by rounding: the next cursor is the
  number actually returned, not the requested limit.

## What is broken or missing

- Offset cursors are unstable across state changes: if a row before the cursor
  is removed between pages, the next page skips one row; if a row is inserted,
  one row is returned twice. For live farm reads (work orders completing, zones
  changing) this is a real duplicate/skip hazard, even though a single static
  walk is exact.
- The paged readers do not sort rows themselves; stability depends on the
  underlying collection order being stable (arrays are, but filtered/sorted
  views must be).
- No `cursor` is opaque/signed, so a caller can jump arbitrarily.

## Fix

- For mutable collections, use a keyed cursor (last seen id/tick, `WHERE key >
  cursor`) and document ordering; for static reads keep offsets but validate
  that the source order is deterministic.
