# Stage 3 — Night close

**Question:** tracing a real `end_phase`, does the kernel write `q_day` for every dirty cropped cell
exactly once?

Design anchors: `lat.md/simulation.md#Tick ordering` (`endPhase` → `runTick` → agronomy slot);
`lat.md/spatial-internals.md#Cell kernels` (`closeDayCell` closes the day); `lat.md/spatial-realism.md#Grid truth`
(per-cell Night close).

## What works (source-verified)

- Live caller chain: `facade.ts#endPhase` → `tick.ts#runTick` → agronomy system →
  `src/farmbench/engine/agronomy.ts:2261-2265` →
  `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` → Night branch `:1692-1787` →
  `closeNightChunks` (`:1326-1514`) → `src/farmbench/engine/spatial/kernels.ts#closeDayCell`
  (`:290-321`).
- On Night, zone-commit deltas land first with `markDirty: false` (`:1697-1707`), the fourth kernel
  slice runs (`:1711`), then a cropped field is closed (`:1712-1726`). `lastNightClosed` is stamped
  (`:1727-1730`), `lastDayClose` stored (`:1731`), checksum refreshed only when cells closed
  (`:1732`), and canonical `state.gridQuality.fields[field.id]` is written with `qDay`,
  `qDayByZone`, year/day, checksum and burn receipt (`:1733-1740`).
- `closeNightChunks` walks `entry.dirty.dirtyList()` **once** per chunk (`:1348,1417-1472`), builds
  the kernel input from the per-cell arrays (`:1419-1429`), calls `closeDayCell(...,
  DEFAULT_SENSITIVITIES)` (`:1433-1437`) and writes `entry.field.qDay[cellIndex]` exactly once
  (`:1438`). Dirty chunks are cleared after the walk (`:1471`), so a second close cannot revisit the
  same cells until re-dirtied.
- **No-sample guard is now explicit** (`:1430-1432`): a dirty chunk with no accumulated weight
  keeps its previous `q_day` instead of collapsing to 0. This resolves the prior audit's F3.
- Fallow/uncropped Night clears all running arrays, weights and dirty bits (`:1755-1766`) — resolves
  the e2e spec's historical HIGH-2 ("non-cropped Night clears dirty bits without zeroing
  accumulators").

## What is broken or missing

- **F8 [Low] — `lastNightClosed` is stamped even when `closed === 0`.** `entry.lastNightClosed` is set
  unconditionally for a cropped field (`:1727-1730`) while `closed` (dirty-chunk count, `:1510`) may
  be 0 and `dayClose` is then `null` (`:1488-1490`). To the agent "last closed day" then claims a
  close that wrote no cells. Fix: stamp only when `closed > 0`, or publish `closed`/`cellsClosed`
  alongside `lastNightClosed` in `get_grid_status`.
- `GridFieldStats.dirtyClosed` is set from `closed.closed`, which is **dirty-chunk count**
  (`:1510,1747`), not closed-cell count; the receipt has the cell count (`cellsClosed`, `:1492`).
  The field name invites a wrong reading. Fix: rename to `dirtyChunksClosed` or document it.
- **not-re-probed:** no live `end_phase` trace was executed; the chain above is static.

## Fix

Exact fixes are F8 and the `dirtyClosed` naming note above; otherwise the close path is correct.

**Evidence:** source-verified with live-caller chain; committed-artifact cross-check
`tests/unit/engine/grid-tick-wiring.test.ts:315-385` (Night close: dirty chunks only, equals full
close; fallow fields skip close) — read, not executed.
