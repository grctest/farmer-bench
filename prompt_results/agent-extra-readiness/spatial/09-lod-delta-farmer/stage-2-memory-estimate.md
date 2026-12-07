# Stage 2 — Memory estimate

Drive `estimateGridMB` past `DEFAULT_MAX_GRID_MB`; is the projection correct and bounded?

**Verdict: Partially functional.** The arithmetic is correct and bounded, but the estimate used
for the LOD decision is not the same geometry as the allocation, so "estimate ≤ cap" does not
guarantee "allocation ≤ cap".

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `estimateGridMB(cells, layers)` exported (`lod.ts:40`); projected via `get_grid_status.lod.estMB` (`registry/grid.ts:109-112`). |
| Reachable | Called by `decideLOD` (`lod.ts:104`) and `gridMemoryMBForEstimate` (`grid-tick.ts:1349`). |
| Executed | Every grid tick through `ensureFieldGrid` (`grid-tick.ts:433-442`). |
| Effective | Returns `cells × layers × 4 / 1_048_576`; validates non-negative safe integers. |
| Observable | `estMB` surfaced in the tool. |
| Settled | Pure; no state. |
| Repeatable | Pure and deterministic. |

## Stage trace

- **Tool/schema:** `get_grid_status` read of `lod.estMB`.
- **Handler:** `gridMemoryMBForEstimate(cells, entry.field)` returns exact bytes when a field is
  resident (`grid-tick.ts:1344-1350`), otherwise the layer estimate.
- **Engine mutation:** none.
- **Scheduler/Night caller:** `ensureFieldGrid` builds `lodInput` with
  `base1mCells = gridGeometryFor(w,h,1).cells` and `layers = GRID_ESTIMATE_LAYERS = 27`
  (`grid-tick.ts:429-438, 151-152`).
- **Persisted state/invariants:** none.
- **Observation/alert:** see stage 4.
- **Ledger/NAV:** none.
- **Source symbols:** `lod.ts#estimateGridMB`, `lod.ts#cellsAt`, `grid.ts#gridGeometryFor`.
- **Evidence class:** source-verified.

## Defect

`cellsAt` uses `floor(base1mCells / m²)` (`lod.ts:48-50`) while `allocFieldGrid` uses
`gridGeometryFor` = `ceil(width/m) × ceil(height/m)` (`grid.ts:71-72`, `layers.ts:101-108`). The
allocation is ≥ the estimate, so a field that just fits by estimate can exceed the cap once
allocated. `lodEstimateParityNote` was written to expose exactly this delta (`lod.ts:130-144`) but
has no live caller (F09-02).
