# 05 — Cursor walk

**Stage:** page through a large set and confirm every cell appears exactly
once, in a stable order.

## Source trace

`get_zone_detail` (`src/farmbench/tools/registry/observability.ts:1265`)
projects a zone's share of the field grid (`totalCells = round(fieldCells ×
zone.acres / field.acres)`) and serves `{cellIdx, zoneId}` rows by index range.
Because it pages over an arithmetic index range, the cursor math cannot drop or
duplicate a row in the happy path (`start = min(cursor, totalCells)`,
`count = min(limit, totalCells - start)`, `nextCursor = start + count`). The
handler additionally computes a self-check `pageAudit` at line 1441 that walks
the zone from cursor 0 to `null` and reports `pages`, `cellsCovered`,
`cellsTotal`, `complete` and `duplicate`.

## What the probes show

`probes/probe-03-page-bounds-cursor-walk.seed1.ts` walked a patched 4,000-cell
field (2,000 cells per zone) through the live `get_zone_detail` tool with
`limit: 25`:

```
pages: 80
cellsSeen: 2000
uniqueCells: 2000
first: 0, last: 1999
sortedStrictlyAscending: true
pageAudit: { pages: 80, complete: true, duplicate: false }
```

No cell dropped, none duplicated, order stable and ascending.

`probes/probe-07-zone-detail-cost.seed1.ts` (output in
`probes/probe-07-zone-detail-cost.seed1.out`) ran the same check on the real
seed-1 zone (`F-001`/`Z-01`, 80,900 cells, field 200×809):

- At `limit: 25`: `pageAudit.pages = 3236`, `cellsCovered = 80900`,
  `complete: true`, `duplicate: false`; three calls took 17 / 7 / 12 ms.
- At `limit: 5`: `pageAudit.pages = 10001`, `cellsCovered = 50005`,
  `cellsTotal = 80900`, `complete: false`, `duplicate: false`.

The `limit: 5` result is a **false negative**, not a dropped cell: the audit
loop breaks at `pages > 10_000`
([`observability.ts:1453`](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:1453)),
so any zone whose cell count exceeds `10_000 × limit` is reported incomplete
even though the cursor walk is valid. At the default limit 25 the seed-1 zone
stays under the cap (3,236 pages), but a smaller caller limit trips it.

Secondary cost finding: because the audit runs on every request, `get_zone_detail`
is O(zone cells) per call even when returning 25 rows — 7–17 ms per call on
seed 1's 80,900-cell zone. At 365 days and many agent turns this is avoidable
overhead.

## Verdict

**PASS on cursor correctness** (exactly once, stable, ascending). **FAIL on the
published `pageAudit` under small limits** and O(cells) per-request cost, both
recorded in [findings-and-fixes.md](findings-and-fixes.md) (F3).


**Post-fix note (2026-12-31):** resolved — `pageAudit` is now arithmetic
(`pages = ceil(totalCells / limit)`, `complete` from the last page closing the
cursor), complete at every limit, and O(1) per request. Re-run probe-07 shows
limit 5 → `pages: 16180, complete: true` and limit 25 → `pages: 3236,
complete: true`. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
