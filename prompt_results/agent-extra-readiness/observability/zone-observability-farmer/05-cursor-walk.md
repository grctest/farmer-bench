# Stage 5 - Cursor walk

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified (static proof); runtime-probed: none.

## Contract

`lat.md/engine-support.md#Zones and spatial readers` names
`src/farmbench/engine/zone-observability.ts#paginate` as the pager for large
spatial readers, and `lat.md/tool-plumbing.md#get_grid_status entry` documents
that grid rows page at 25. The prompt's suspicion is that page cursors drop
cells when the limit is capped or the cursor advances incorrectly. The cursor
is a numeric offset (`src/farmbench/engine/zone-observability.ts#PageResult`,
31-36).

## Static walk proof for `zone-observability.ts#paginate`

For a fixed array `rows` of length `n`, cursor `c` (validated non-negative safe
integer) and limit `l` (validated 1..25):

- `sliced = rows.slice(c, c + l)`; its length is `min(l, max(0, n - c))`.
- `nextCursor = c + sliced.length` when `c + sliced.length < n`, else `null`
  (51-55).

Walk from 0: page 1 is `[0, len1)`, next is `len1`; page 2 starts exactly where
page 1 ended. Since `sliced.length` (not the requested `l`) is added, a short
final page ends the walk with `null` rather than skipping past the end. By
induction every index in `[0, n)` appears in exactly one page and no index is
repeated. A cursor past `n` yields an empty page and `null`; it cannot loop.
Example: `n = 60`, `l = 25` -> pages `[0,25)`, `[25,50)`, `[50,60)`,
`nextCursor` 25, 50, null.

This holds for the *same* array. It does not make the walk snapshot-stable.

## Per-tool walk behaviour

| Tool | Rows | Stability |
|---|---|---|
| `get_zone_detail` | synthetic `Array.from({length: widthCells*heightCells})` (observability.ts:1322-1330) | Index-stable for a state. No cell dropped or duplicated, but every row is `{cellIdx, zoneId}` for the requested zone regardless of where the cell actually lies (ZO-M5), and the full array is re-allocated each call. |
| `get_grid_status` | `state.fields.map(...)` (grid.ts:187-242) | Stable while the field list is; page payloads include heavy live summaries. |
| `get_zone_alerts` | `buildZoneAlerts(state)` filtered by `type` (observability.ts:1546-1551) | Recomputed each call from mutable state. A mutation between pages shifts offsets, so a walker can skip or repeat alerts (the offset-paging caveat). No snapshot or keyed cursor exists. |
| `get_nav_breakdown` | three independent lists paged with one shared cursor (observability.ts:1474-1516) | Each list has its own `nextCursor`; walking "all" requires tracking three cursors. Their totals can differ from the NAV bucket they claim to reconcile to (ZO-M1). |
| `get_herd_status` | per-herd animal table, sorted by animal id (livestock-cohorts.ts:810-825) | Stable within a herd/state, but the same cursor is applied to every herd, and the default call is rejected (ZO-H1). |

## What works

- No drop/duplicate from the cap: the cap is enforced by refusal at the tool
  boundary, and `paginate` adds the returned slice length, so a partial last
  page terminates correctly.
- Invalid cursors cannot silently restart a walk through any current tool,
  because every tool validates with `pagingError` first.

## What is broken or missing

- **ZO-L1 (Low):** `paginate` normalises an invalid cursor to 0 instead of
  rejecting, which is exactly the "cursor advances incorrectly" failure mode
  for any future unguarded caller.
- **ZO-M5 (Medium):** the zone cell walk is exact over indices but empty of
  information and misattributes the whole field to one zone.
- **ZO-M1 (Medium):** the NAV zone-line walk cannot be reconciled to the NAV
  total; see [08-evidence-and-settlement.md](08-evidence-and-settlement.md) and
  the findings file.
- **ZO-M11 (Medium):** there is no committed cursor-walk probe at all; no
  driver, persona or reference year references the zone read tools (see
  [08-evidence-and-settlement.md](08-evidence-and-settlement.md)).

## Fix

- Add a keyed/snapshot cursor (`lastId` + state hash) for `get_zone_alerts` and
  the NAV lists, or explicitly document offset semantics in the tool contract.
- Compute `get_zone_detail` cell pages from the zone's row strips rather than
  a field-wide array.
- Commit a fixed-seed cursor-walk probe artifact for a multi-zone field
  (page 0..k) proving exact-once coverage.
