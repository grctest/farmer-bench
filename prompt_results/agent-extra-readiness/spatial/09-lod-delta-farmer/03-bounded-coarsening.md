# Stage 3 — Bounded coarsening

Question: drive `decideLOD`; does it only step `1 → 5 → 10`, never coarsen beyond the ladder, and always mark a degraded decision?

## What the source shows

- `decideLOD` (`src/farmbench/engine/spatial/parallel/lod.ts:97`) walks `[1, 5, 10]` from the requested index and returns the first size whose estimate fits, or `10` even if still over budget (`estMB <= maxGridMB || cellM === 10`, `lod.ts:117`). It cannot return a size outside the ladder.
- `degraded = cellM !== requestedCellM`, and a degraded decision always carries a non-null `warning` string (`lod.ts:118-126`).
- `enforceLOD` (`lod.ts:83`) throws if a degraded decision lacks a warning; the live caller uses `enforceLOD(...).decision` only under strict enforcement, otherwise `decideLOD` (`src/farmbench/engine/spatial/grid-tick.ts:466-469`).
- The decision is consumed by `ensureFieldGrid` before `allocFieldGrid` (`grid-tick.ts:466-494`), so the guard is genuinely on the allocation path, not bench-only.

## Reachability

`requestedCellM` comes from `field.gridRef.cellM`, created at 1 by `buildGridRefForField` (`src/farmbench/engine/scenario.ts:511-520`). At 1 m the per-field estimate for the largest 240-acre parcel is ~107 MB < 256 MB, so `decideLOD` always returns `1` with `degraded: false`. No live input can make it step to 5 or 10:

- `maxGridMB` is not configurable (see `02-memory-estimate.md`);
- field sizes are bounded by the land catalog (max 240 acres);
- requesting `cellM: 5/10` via `spatial.cellM` only starts the ladder lower and never produces a downgrade.

## Verdict

**Logic: PASS** (ladder-bounded, always warned, never silent). **Reachability: FAIL** — the coarsening branch is dead in shipped configurations, so neither the agent nor a scripted 365-day run can observe bounded coarsening or a degraded decision.
