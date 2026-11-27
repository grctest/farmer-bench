# Stage 7 — Visible degradation

Question: is cap/LOD fallback observable to the agent through state or observation, not only an internal log?

## Source-verified notices and state

- LOD: `grid-tick.ts#ensureFieldGrid:392-397` calls `decideLOD`; `:836-849` emits a `GRID_LOD_DOWNGRADE` notice with the warning text, once per field. The `GridFieldEntry` stores `lodWarning` and `lodWarned` (`:426-429`).
- Cap: `scheduler/index.ts:959-965` emits `WORK_ORDER_MASK_FALLBACK` as a notice (`effects.ts:165-182`), readable via `get_notices`.
- `GridFieldStats` carries `lodDegraded` and `cells` (`grid-tick.ts:878-891`), but `lastGridTickStats()` (`:236-238`) is a diagnostic array with no tool consumer.

## What is broken [source-verified]

`get_grid_status`'s `liveGridSummary` (`tools/registry/grid.ts:69-74`) returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`. It does **not** include `lodDegraded`, `lodWarning`, `qDay` or the last night's closed-chunk count. So the agent must read notices (a separate tool) to learn that degradation occurred, and cannot see the chosen LOD next to the grid ref it is planning with. This is F2.

## Fix

Add `lodDegraded`, `lodWarning`, `qDay`, `qDayByZone`, `lastNightClosed` and `dirtyClosed` to `liveGridSummary`, plus a `get_notices` filter by code so an agent can list `GRID_LOD_DOWNGRADE` / `WORK_ORDER_MASK_FALLBACK` deterministically.
