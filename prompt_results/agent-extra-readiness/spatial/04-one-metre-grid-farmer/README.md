# Audit index — 04-one-metre-grid-farmer

**Prompt:** `prompts/extra-prompts/spatial/04-one-metre-grid-farmer.md`  
**Lens:** A 1 m grid allocates rasters, ticks 1460 times and degrades visibly past the mask cap.  
**Verdict:** PARTIAL — geometry/allocation/addressing/cadence live; full-season 1 m and degradation visibility missing

## Evidence legend

- **source-verified** — file/symbol traced in current `src/` with a named live caller chain.
- **runtime-probed** — freshly re-run against current source with `--seed 1` (or a module-level probe importing current symbols).
- **committed-artifact** — pre-existing committed probe output retained as evidence; not re-run this audit.

## Stage index

| Doc | Stage | Verdict |
|---|---|---|
| 01-orientation.md | Orientation — grid existence, cellM, gating | Gap: cellM visible, degradation not |
| 02-geometry.md | Geometry | Works |
| 03-allocation.md | Allocation | Works |
| 04-deterministic-addressing.md | Deterministic addressing | Works |
| 05-tick-cadence.md | Tick cadence | Works (constant and wiring) |
| 06-coverage-cap.md | Coverage cap | Works (notice emitted), unstructured |
| 07-visible-degradation.md | Visible degradation | Gap |
| 08-evidence-and-settlement.md | Evidence and settlement | Gap — full 1 m year not completed |

## What works

- `createGridRef` (`grid.ts`) derives rows/cols/cells/64-cell chunks from metres; a 20×20 m 1 m probe returned 20×20=400 cells and 1 chunk with `CHUNK_CELLS`=64 (runtime-probed).
- `allocFieldGrid` (`layers.ts:97-129`) allocates 18 Float32 rasters per field and is live at scenario build (`grid-tick.ts:409`, `io.ts:86`) (source-verified).
- `cellRngIndex` (`grid.ts:157`) gives stable salted addresses; probe cell 123 salts 0/10 → 99072/99082 (runtime-probed).
- `GRID_TICKS_PER_YEAR` (`grid-tick.ts:112`) = `TICKS_PER_CROP_YEAR` = 4×365 = 1460, and `applyGridTickToState` is wired at the agronomy tick tail (source-verified).
- `WORK_ORDER_MASK_CELL_CAP` (100,000) with `noteMaskFallback` emits `WORK_ORDER_MASK_FALLBACK` through the live scheduler effect stream (`scheduler/index.ts:959-965`) (source-verified).

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F1 | Medium | 1 m realism season did not finish in the audit budget |
| F2 | Medium | LOD/qDay degradation absent from grid status view |
| F3 | Medium | Cap fallback notice lacks structured fields/enabling tool |

## Now-fixed / resolved

- **Earlier "null coverage without notice" claim is stale** — `work-orders.ts:1036-1039` calls `noteMaskFallback`, routed to live effects at `scheduler/index.ts:959-965`; `ensureFieldGrid` uses `gridGeometryFor(...).cells` (source-verified). (source-verified)
- **Allocation/addressing verified live, not no-ops** — `allocFieldGrid` allocates 18 rasters at 1 m (runtime-probed geometry); `cellRngIndex` stable addressing confirmed (runtime-probed); live callers `grid-tick.ts:409`, `io.ts:86`, `layers.ts:147`, `weather-field.ts:124` (source-verified). (runtime-probed, source-verified)

Geometry, allocation, stable addressing, 1460-tick cadence and cap fallback are real. Blockers are 1 m runtime evidence and observability of degradation.

See `findings-and-fixes.md` for exact file/symbol fixes and caller chains.
