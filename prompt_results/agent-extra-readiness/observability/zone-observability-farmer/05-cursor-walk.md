# Stage 5 - Cursor walk

Does a page walk visit every cell exactly once, in a stable order?

## Contract

`paginate` returns `{rows, total, nextCursor, limit}` and the cursor is a
numeric offset (`src/farmbench/engine/zone-observability.ts:29-60`).

## What the source shows (verified)

For a static array the walk partitions exactly:

- `sliced = rows.slice(cursor, cursor + limit)` (`:49`);
- `nextCursor = cursor + sliced.length < rows.length ? cursor + sliced.length : null` (`:50-53`).

Worked example (`rows.length = 30`, `limit = 25`): page 1 -> rows 0..24,
`nextCursor = 25`; page 2 -> rows 25..29, `nextCursor = null`. Short final page,
`cursor > rows.length`, empty list and `limit > 25` (clamped by `:45-48`) all
terminate correctly. No row is dropped or duplicated for a fixed list.

Order is stable per source: work orders in state order, zones in field order,
lots in inventory order, and `Object.entries(zoneProgress)` in insertion order
(`zone-observability.ts:546-644`).

## Where the walk breaks

- **ZO-01 (High)** - `get_zone_detail` does not partition a zone set at all. It
  builds `widthCells * heightCells` cells and labels every one with the
  queried `zoneId` (`observability.ts:1324-1332`). Walking zones Z-01 then Z-02
  returns the same cell indices twice with contradictory ownership; the union
  is not a partition. It also allocates the whole field cell array per call
  (at `cellM: 1`, a 40-acre field is ~162k objects) just to slice 25.
- **ZO-08 (Medium)** - `get_nav_breakdown` uses one cursor for zones, lots and
  heads (`observability.ts:1476-1516`). The lists have different totals, so
  `zonesNextCursor`, `lotsNextCursor` and `headsNextCursor` disagree. An agent
  that follows the last cursor it read for one section silently abandons the
  remainder of the others.
- **Offset-cursor design caveat** - an offset cursor is only exact while the
  underlying list is unchanged. `get_zone_alerts` rebuilds alerts on every call
  (`observability.ts:1553-1557`); if an alert disappears between pages, later
  rows shift and one row is skipped. This is inherent to offset cursors, not a
  coding slip; an id-based cursor or a snapshot token would fix it.

## Verdict

**Cursor math is correct for a static list; the per-zone walk is not a
partition, and multi-list paging is ambiguous.**
