# Stage 1 — Orientation

Under `--seed 1` the agent cannot see the chosen `cellM` or an LOD downgrade flag in structured briefing data; the warning only arrives as a generic notice. `[SOURCE][RUNTIME]`

## What is exposed

- `get_grid_status` payload has `grid.cellM` (when `gridRef` exists) and a conditional `liveGrid.cellM`, but no `lodDegraded`, ladder, or estimate. `[SOURCE]`
- `buildObservation` has no LOD section (`observe.ts:371` is its only ruleset read). A `GRID_LOD_DOWNGRADE` notice is emitted into `state.notices` by `grid-tick.ts:836-848` and will appear as generic notice text. `[SOURCE]`
- `bun run farmbench smoke --seed 1` [RUNTIME] → 4 phases, `stateHash e4f7b0d0…`; no LOD fields.

## Verdict

PARTIAL (F3) — the warning is reachable but not structured. Fix: project `GridFieldStats` (`grid-tick.ts:149-162`) into observation and `get_grid_status`.
