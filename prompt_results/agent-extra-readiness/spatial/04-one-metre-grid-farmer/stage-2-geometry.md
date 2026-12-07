# Stage 2: Geometry

Drive `createGridRef` for a 1 m field: do rows, cols and `CHUNK_CELLS` yield the expected raster count?

Verdict: **Functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `createGridRef` (`grid.ts:86`). |
| Reachable | Yes | `buildGridRefForField` (`scenario.ts:511-539`), `allocFieldGrid` (`layers.ts:108`). |
| Executed | Yes | Scenario build and allocation. |
| Effective | Yes | Integer geometry. |
| Observable/recoverable | Yes | `cells`, `chunks`, `rows`, `cols` exposed. |
| Settled/durable | Yes | Stored on `field.gridRef`. |
| Repeatable/economical | Yes | Pure integer math. |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: exported constructor.
- Handler: `gridGeometryFor` (`grid.ts:50-83`).
- Engine mutation: none.
- Scheduler/Night caller: `ensureFieldGrid`.
- Persisted state/invariants: `invariants-advanced-systems.ts:316-329`.
- Observation/alert: `get_grid_status`.
- Ledger/NAV: none.
- Source symbol: `spatial/grid.ts#createGridRef`.
- Evidence class: source-verified; no probe run.

## Arithmetic for the opening field

Field F-001: `widthM` 200, `lengthM` 809 (`scenario.ts:706-707`), 40 acres. At `cellM = 1`:

- `cols = ceil(200/1) = 200`, `rows = ceil(809/1) = 809`, `cells = 161,800`.
- `chunkCols = ceil(200/64) = 4`, `chunkRows = ceil(809/64) = 13`, `chunks = 52`.
- `CHUNK_CELLS = 64` (`grid.ts:17`); a chunk holds up to 4,096 cells.

This is the expected raster count. LOD estimate: `27 layers × 161,800 × 4 B = 17,474,400 B ≈ 16.7 MB`, below the 256 MB cap, so the 1 m decision is kept (`grid-tick.ts:429-452`).
