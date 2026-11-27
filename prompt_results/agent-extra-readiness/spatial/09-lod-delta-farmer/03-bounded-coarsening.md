# 3 — Bounded coarsening

`decideLOD` steps only `1→5→10`, never beyond, and always marks a degraded decision with a non-null warning.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/lod.ts:91-116`: `ladder = [1,5,10]`, starts at `requestedCellM`'s index, picks the first `cellM` whose `estMB <= maxGridMB`, and accepts `10` even when still over budget (`:103`). `degraded = cellM !== requestedCellM`; the warning string is non-null exactly when degraded (`:110-112`). `cellsAt:46-48` uses `max(1, floor(base1mCells / m²))`.
- `[PROBE]` `base1mCells = 1e3` → `{cellM:1, estCells:1000, estMB:0.103, degraded:false, warning:null}`; `1e5` → `{cellM:1, estMB:10.30, degraded:false}`; `1e7` → `{cellM:5, estCells:400000, estMB:41.20, degraded:true, warning:'LOD guard: estimated 1030.0MB exceeds maxGridMB 256MB; cellM 1m → 5m (400,000 cells, 41.2MB). Fidelity reduced — see realism/08.'}`. No case returned a non-ladder size.
- `[PROBE]` `enforceLOD` on the same inputs returned the same decision plus `briefingWarning` equal to the warning and `mustWarn:true` when degraded; it throws only if a degraded decision lacks a warning (`:76-78`), which `decideLOD` never produces.
- `[SOURCE]` Live wiring: `ensureFieldGrid:392-397` uses `decision.cellM` for `allocFieldGrid:409-415` and stores `lodWarning: decision.warning` on the entry (`:428`).

**Works:** ladder is bounded and degradation is never silent in state. **Broken for an agent:** `enforceLOD` (the named guard) is never called; `decideLOD` alone supplies the warning. **Fix:** call `enforceLOD` from `ensureFieldGrid` and use its `briefingWarning`/`mustWarn` to build the notice (stage 4 fix).
