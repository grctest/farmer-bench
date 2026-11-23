# Stage 5 — Cursor walk

## Question

Page through a large set and confirm every cell appears exactly once, in a stable order.

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers` names `paginate` as the large-reader pager; `observability.ts:5-7` promises "all lists paginate with cursor/limit capped at 25 items." `src/farmbench/engine/zone-observability.ts#paginate:36-58` documents the numeric-offset cursor contract.

## What works

Two independent `--seed 1` walks were executed:

**A. 60 zone-complete alerts through the real `get_zone_alerts` handler.** A synthetic realism state with 15 work orders × 4 zones at 100% produced 60 `ZONE_COMPLETE` alerts via `buildZoneAlerts`. Walking `get_zone_alerts` with `limit: 25`:

| Page | Cursor in | Rows | `nextCursor` | `total` |
|---|---|---|---|---|
| 1 | 0 | 25 | 25 | 60 |
| 2 | 25 | 25 | 50 | 60 |
| 3 | 50 | 10 | null | 60 |

Observed: `walk total seen 60`, `unique 60`, `orderStable true` (the concatenated alert ids exactly equal the full `buildZoneAlerts` order). No cell/alert dropped or duplicated.

**B. 300 cells through `get_zone_detail`.** A synthetic field `F-BIG` with `gridRef {cellM:10, widthCells:20, heightCells:15}` and zone `Z-BIG` produced 300 cells. Walking with `limit: 25`: `pages 12`, `cells 300`, `unique 300`, `contiguous true` (`cellIdx` 0…299 in order). This exercises the same `paginate` call at `observability.ts#getZoneDetail:296-300`.

**C. Pure helper walk.** `paginate(rows60, 0, 25)` → 25/25/10 with cursors 25/50/null, `walk unique 60`, `orderOK true`.

The cursor math advances by the actual number of rows returned (`safeCursor + sliced.length`), so even a final short page terminates with `nextCursor: null` rather than looping or dropping.

## What is broken or missing for an AI agent

- **Ordering is array-insertion order, not a documented semantic sort.** `get_zone_alerts` paginates `buildZoneAlerts(state)` directly (`observability.ts:898-901`); `get_field_status` paginates `state.fields` and `get_zone_detail` builds cells by `cellIdx`. The observed order is stable within a state, but `buildZoneAlerts` iterates `Object.entries(zoneProgress)` and `state.workOrders` in insertion order, so a state rebuilt with a different insertion order yields a different page layout. An agent that caches "page 2 = these zones" across a tick can be wrong after state changes.
- **Page validity is not re-checked across ticks.** If the underlying array shrinks between calls, a previously returned `nextCursor` may now be past the end; `paginate` returns an empty page with `nextCursor: null` (safe) but the agent has no signal that the set changed. `total` is returned per page, so the agent can compare totals, but no `generation`/`stateHash` is attached to a page result.
- **`get_nav_breakdown` cannot be walked section-by-section with a single cursor** (see stage 1 / F6): the same `cursor` applies to zones, lots and heads, so a 60-line zone section cannot be fully paged while a 3-line lot section is on the same cursor.

## Fix

1. Sort paged rows by a stable key (`zoneId`, `cellIdx`, `alert.id`) before `paginate` so order is independent of insertion history; document the key in each tool description.
2. Include `stateHash` or a `total`-change signal in `PageResult` so a cursor can be validated against a changed set.
3. Add independent per-section cursors to `get_nav_breakdown` (F6).

## Evidence citations

`src/farmbench/engine/zone-observability.ts#paginate:37-58`; `src/farmbench/tools/registry/observability.ts#getZoneAlerts:898-901`, `#getZoneDetail:296-300`; `--seed 1` probe fields: `synthetic ZONE_COMPLETE alert count`, per-page lines, `walk total seen/unique/orderStable`, `cell walk pages/cells/unique/contiguous`.
