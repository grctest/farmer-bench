# Stage 3 — Night close

Question: trace a real `end_phase`; does the kernel write `q_day` for every dirty cropped cell exactly once?

## What the source shows

- Live caller: `applyGridTickToState` (`src/farmbench/engine/spatial/grid-tick.ts:1148`) runs from the agronomy system each phase; at Night, for a field where `isCroppedField` is true (`grid-tick.ts:581-583`), it calls `closeNightChunks` (`grid-tick.ts:1210-1214`).
- `closeNightChunks` (`grid-tick.ts:959`) takes `entry.dirty.dirtyList()` (ascending, unique bitset ids, `src/farmbench/engine/spatial/grid.ts:258-264`), walks every cell of each dirty chunk, writes `entry.field.qDay[cellIndex] = closeDayCell(...)` (`grid-tick.ts:1030-1047`), then clears the chunk bit (`grid-tick.ts:1058`).
- Exactly once per cell per Night: the bitset cannot repeat a chunk, `cellsOfChunk` enumerates each cell once, and the bit is cleared after the pass. A cell in a clean chunk keeps its previous `qDay` (no write).
- `end_phase` reaches this through the agronomy tick; `lat.md/simulation.md#Phase clock` fixes Night as the phase with zero interactive rounds, and the close happens in the Night tick regardless of agent actions.

## Gaps

- Only dirty chunks are closed. On a cropped field with no work, rain or hail for a day, no chunks are dirty, so `q_day` stays at the previous day's value rather than being recomputed for the new day. That is intentional ("clean chunks are skipped") but means `q_day` is not a per-day truth for untouched cells.
- The close runs for all cells of a dirty chunk, including headland cells outside any zone strip; `qDayRollup` only consumes zone cells.
- If the field stops being cropped, the Night branch clears dirty bits without closing or zeroing (see `06-clean-up.md`).

## Verdict

**PASS** for exactly-once writes over the dirty set; the remaining issues are about which cells are in that set, not about double writes. Runtime not re-probed.
