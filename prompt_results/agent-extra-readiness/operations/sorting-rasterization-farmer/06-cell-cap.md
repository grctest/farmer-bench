# 06 — Cell cap (100,000 cells)

## Question

Push total cells past `WORK_ORDER_MASK_CELL_CAP` (100000): does `coverageGridForOrder` return `null` silently while the advance path logs a cell-count fallback note?

## Contract in the docs

- `lat.md/scheduler.md#Coverage and zones`: "`coverageGridForOrder` synthesizes a square grid from `order.acres` at `cellM` of 1, 5, or 10 (default 10) and returns null once cells exceed `WORK_ORDER_MASK_CELL_CAP` = 100,000 ... forcing the permille fast path."
- Prompt note: "the 100000-cell boundary is where `coverageGridForOrder` returns `null` and the advance path logs a cell-count reason; verify where the `cellM = 1` cell-cap boundary falls (100000 cells is about 24.7 acres)."

## Source trace

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP = 100_000` (L932).
- `#coverageGridForOrder` (L966–1014): `if (grid.cells > WORK_ORDER_MASK_CELL_CAP) return null;` — no `onNote`, no logging; the function is a pure read so the null is by design.
- `#advanceWorkOrder` (L1328–1341): when `grid === null`, it recomputes `cells = areaSqM / (cellM * cellM)` and then reports:
  - `unsupported cellM` → `maskDetail = 'unsupported-resolution'`, and
  - `cells > WORK_ORDER_MASK_CELL_CAP` → `noteMaskFallback(order.id, `${Math.round(cells)} cells over cap`, onNote); maskDetail = 'cell-cap'`.
  - `doneRuns` falls back to `permilleBandsForProgress`.
- `#workOrderCoverageNote` (L1459): `cell-cap` → `{ mapState: 'unavailable', reason: 'cell-cap', capValue: 100000 }`; `unsupported-resolution` → `{ mapState: 'unavailable', reason: 'unsupported-resolution' }`.
- `#coverageGridForOrder` derives columns/rows through `gridGeometryFor` (`ceil(widthM/cellM)`, `ceil(heightM/cellM)`), so the effective boundary is the largest square whose `ceil(side)^2 <= 100000`, not the naive `100000 m² / 4046.856 acres` ratio.

## Probe observations (`--seed 1`)

Boundary scan at `cellM = 1` (`coverageGridForOrder({fieldId:'F-001', acres, coverage:{cellM:1,...}})`):

| acres | grid cells | result |
|---|---|---|
| 24.5 | 99,225 | grid |
| 24.6 | 99,856 | grid |
| 24.67 | 99,856 | grid |
| 24.68 | — | `null` |
| 24.8 | — | `null` |
| 40 | — | `null` |

- Largest accepted square is 316×316 = 99,856 cells → `316² / 4046.8564224 = 24.675` acres. The next integer side is 317 → 317² = 100,489 > 100,000. So the practical boundary is **≈24.675 acres at cellM 1** (the prompt's "about 24.7 acres" is right to one decimal; the exact boundary is 316² m²).
- `coverageGridForOrder` returns `null` silently (probe: `cellCapGrid === null`; no note is attached to the call itself).
- Real 40-acre whole-field order at `cellM = 1` (zones `Z-01`+`Z-02`): `coverageGridForOrder` → null; `advanceWorkOrder` emitted `[work-orders] mask cap exceeded; falling back to permille bands: WO-CELLCAP (161874 cells over cap)`; `maskDetail: "cell-cap"`; `coverageNote: { mapState: "unavailable", reason: "cell-cap", capValue: 100000 }`; `doneRuns` 1 run (permille band); `doneAcres: 20`, `progressPct: 50`; invariants ok.
  - Note the reported count `161874` is `acres*4046.856/(cellM²)` (unrounded), while the actual square grid would be `ceil(403.9)² = 162,409` cells. The number is diagnostic, not an allocation.
- Resolution control (same 40 acres, `cellM = 5`): grid 81×81 = 6,561 cells → `maskDetail: "full"`.
- Unsupported `cellM = 7` (direct helper state, not reachable through the tool because `planForZoneRequest` coerces invalid `cellM` to 10): `coverageGridForOrder` → null, advance note `unsupported cellM 7`, `maskDetail: "unsupported-resolution"`, `coverageNote: { mapState: "unavailable", reason: "unsupported-resolution" }` — distinct from a cap.

## Live dispatcher confirmation (`--seed 1`, public tools)

`probes/probe-dispatcher.seed1.ts`:

- Whole 40-acre field at `cellM = 1`: activation OK, one `end_phase` advanced to `doneAcres 26.199` (65.5%; the tractor then broke down and the order moved to `paused_operator`), `maskDetail: "cell-cap"`, `runCount: 2`, `zoneProgress: {Z-01:100, Z-02:31.0}`, observation `coverageNote: { mapState: "unavailable", reason: "cell-cap", capValue: 100000 }`, and exactly one `WORK_ORDER_MASK_FALLBACK` notice `"... WO-001 (161874 cells over cap)"`.
- Single 20-acre zone at `cellM = 1` (81,225 cells ≤ cap): completes in one phase, `maskDetail: "full"`, `runCount: 1`, no fallback note.
- 40-acre whole field at `cellM = 5` (6,561 cells): `maskDetail: "full"`, `coverageNote: { mapState: "full" }`, no fallback note.

So the cell cap is **reachable in ordinary play on the shipped 40-acre field** by asking for `cellM = 1` on a whole-field zoned order, and it is observable through both the notice stream and the observation `coverageNote`.

## Verdict for this stage

**Pass.** The 100,000-cell boundary behaves as documented, `coverageGridForOrder` returns `null` silently, and the advance path emits a `cell-cap` reason note. The cell cap is reachable in normal play on the 40-acre field at `cellM = 1`; the exact boundary is ≈24.675 acres (316×316 cells), and the notice's cell count is area-derived rather than grid-derived.

## Evidence

- `probes/probe-sorting-rasterization.seed1.ts` → `.out` (`cellCapBoundary`, `cellCap`, `cellCapResolutionControl`, `unsupportedResolution`).
- `probes/probe-dispatcher.seed1.ts` → `.out` (`liveDispatch.cellCapWholeField`, `.singleZoneFullMask`, `.coarseWholeField`).
- Source: `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP`, `#coverageGridForOrder`, `#advanceWorkOrder`, `#workOrderCoverageNote`; `src/farmbench/engine/spatial/grid.ts#gridGeometryFor`, `#createGridRef`.
- Test: `tests/unit/engine/work-orders-zones.test.ts` ("above the cell cap falls back to permille bands with a note") passes.

