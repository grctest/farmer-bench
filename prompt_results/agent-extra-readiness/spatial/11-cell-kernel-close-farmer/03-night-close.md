# 3 — Night close

A real Night phase calls `closeNightChunks`, which writes `qDay` for every dirty cropped cell exactly once.

- `[SOURCE]` Live chain: `src/farmbench/engine/agronomy.ts:1652` → `grid-tick.ts#applyGridTickToState:809-971`; on `clock.phase === 'night'` and `isCroppedField(field)` it calls `#closeNightChunks:861-865`, records `lastNightClosed = {yearIndex, day}` (`:866-869`), refreshes the checksum (`:870`) and writes `qualityFields[field.id] = {qDay, qDayByZone, yearIndex, day, checksum}` (`:871-877`). Fallow fields clear dirties without closing (`:893`).
- `[SOURCE]` `closeNightChunks:677-800` iterates `entry.dirty.dirtyList()` (`:691,748`), and for each cell of each dirty chunk calls `closeDayCell(runningWater, runningWeight, DEFAULT_SENSITIVITIES)` and assigns `entry.field.qDay[cellIndex]` (`:761-765`). Chunk ids are sorted by `DirtyChunks.dirtyList()`, so each dirty cell closes once per Night.
- `[SOURCE]` `lastGridTickStats()` (`:232-238`) exposes `dirtyBefore`, `dirtyClosed`, `qDayByZone`, `fieldQDay`, and `checksum` as diagnostics; a seed-1 realism `endPhase` populated stats for `F-001` `[PROBE]`.
- `[PROBE]` No full 365-day Night-close trace was run; the call chain is source-verified and backed by `bun test tests/unit/engine/grid-tick-wiring.test.ts` (17 pass, 8,246 expects).

**Works:** the real Night path writes q_day and publishes a quality seam. **Broken for an agent:** the stats are a module-level diagnostic, not part of observation or a tool payload. **Fix:** project `GridFieldStats` into `buildObservation` and `get_grid_status`.
