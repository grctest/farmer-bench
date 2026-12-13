# Stage 1 — Orientation under `--seed 1`

Question: does the agent see the chosen `cellM` and any LOD downgrade warning in its morning briefing?

## What is supposed to happen

`lat.md/spatial-internals.md#Level of detail` says the grid tick calls the LOD guard before allocation and emits a `GRID_LOD_DOWNGRADE` notice into the Morning briefing, with `lodBriefingWarning` projected verbatim, so "a fidelity loss can never be silent".

## What the source shows

- The opening field is fixed: `src/farmbench/engine/scenario.ts` builds `F-001` with `acres: 40`, `widthM: 200`, `lengthM: 809` and attaches zones + `gridRef` via `attachRealismZonesToField` → `buildGridRefForField`. `buildGridRefForField` defaults `cellM` to `1` (`src/farmbench/engine/scenario.ts:511`).
- Each grid tick calls `ensureFieldGrid` (`src/farmbench/engine/spatial/grid-tick.ts:1163`), which resolves the decision with `decideLOD` (or `enforceLOD` under strict enforcement) and stores `lodWarning: decision.warning` on the entry (`grid-tick.ts:500`).
- The decision input is `base1mCells` for **one field** plus `GRID_ESTIMATE_LAYERS` (29 arrays) and `maxGridMB` defaulting to `DEFAULT_MAX_GRID_MB = 256` (`grid-tick.ts:452`, `lod.ts:45`). 40 acres ≈ 161,800 cells → 161,800 × 29 × 4 B ≈ 17.9 MB, far below 256 MB, so `decideLOD` returns `cellM: 1`, `warning: null`.
- The chosen `cellM` is not in the default observation block; it is only visible through the `get_grid_status` tool (`src/farmbench/tools/registry/grid.ts`, `liveGridSummary().lod`), which requires the tool call and a run store/world context.
- Because `warning` is always `null` in shipped runs, no `GRID_LOD_DOWNGRADE` notice can appear in the briefing (see `04-warning-reach.md` for the reach path that exists).

## Verdict

**Partial / blocked.** The agent can orient on `cellM` only by calling `get_grid_status`; there is no downgrade to see because the downgrade branch is unreachable at shipped farm sizes and cap (see `03-bounded-coarsening.md`). The claim "the agent verifies coarsening stops at the bounded ladder" cannot be exercised through the public surface.
