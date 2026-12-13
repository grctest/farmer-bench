# Stage 4 — Headland exclusion

Question: when zone acres total less than field acres, are the leftover rows excluded from every strip and never double-counted?

## What the source shows

- `usableRows` scales with `ΣzoneAcres / fieldAcres` (`src/farmbench/engine/spatial/grid-tick.ts:394-400`), so a field with 90% zoned acres only gets 90% of rows allocated.
- The assignment loop stops after `usableRows`, so the remaining rows belong to no strip (`grid-tick.ts:420-430`).
- `closeNightChunks` builds its per-zone cell index lists from those strips only (`grid-tick.ts:981-1005`), and `qDayRollup` receives only zone cells (`grid-tick.ts:1060-1070`), so headland cells are excluded from zone means.
- `get_grid_status` reports `headlandRows = grid.rows − Σ covered rows` (`src/farmbench/tools/registry/grid.ts:96-100`), making the exclusion visible.

Edge case: `Math.floor` can leave a phantom headland row when zone acres nominally equal field acres but float division lands just below an integer (e.g. `floor(809 × 0.999999) = 808`). It is at most one row and is conservative (excluded, not double-counted).

## Verdict

**PASS.** Leftover rows are excluded everywhere and never double-counted; the floor edge case is a minor rounding artifact, not a leak.
