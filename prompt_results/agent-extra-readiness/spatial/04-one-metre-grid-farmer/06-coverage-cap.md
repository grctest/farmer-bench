# 06 — Coverage cap

**Question:** push a pass past `WORK_ORDER_MASK_CELL_CAP`; does coverage return
null with a logged fallback rather than silently claiming full cover?

## Source

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP` =
  100,000 (line 932); `WORK_ORDER_MASK_RUN_CAP` = 512 (line 935).
- `coverageGridForOrder` (line 966) synthesizes a square grid from `order.acres`
  at `order.coverage.cellM` (default 10) and returns `null` once
  `cells > WORK_ORDER_MASK_CELL_CAP`.
- `advanceWorkOrder` (line 1182) uses the mask when `order.zones` and
  `order.coverage` exist; when the grid is null it takes the legacy
  `permilleBandsForProgress` path, sets `maskDetail`, and calls
  `noteMaskFallback` → `WORK_ORDER_MASK_FALLBACK_NOTE` (line 945) through the
  caller-supplied `onNote` sink. Progress stays acres-exact (`doneAcres`).
- The live scheduler passes the sink
  (`src/farmbench/engine/scheduler/index.ts:1135-1146`), turning each note into
  a state notice: `{ type: 'emit', code: 'WORK_ORDER_MASK_FALLBACK', message }`.
- `workOrderCoverageNote` (line 1462) converts `maskDetail` into the bounded
  `coverageNote` the observation publishes.

### Resolution and geometry notes

- The work-order coverage `cellM` is **not** taken from the field's 1 m grid:
  `planForZoneRequest` (`src/farmbench/tools/registry-work-order-zones.ts:262-265`)
  reads `cellM`/`cell_m` from the tool args and defaults to **10**. On a 40-acre
  field the default mask is 1,681 cells (10 m), not 161,800 (1 m).
- The mask grid is a synthetic square from `order.acres`
  (`coverageGridForOrder`, line 1011) — not the field's real 200×809 geometry.
  The optional field-geometry path exists (`AdvanceCoverageOptions.coverageGeometryFromFieldEnabled`,
  line 448) but the live scheduler call passes no options, and
  `coverageGeometryFromFieldEnabledFor`/`polygonCoverageMaskingEnabledFor`
  (`src/farmbench/engine/run-config.ts:320,326`) have zero callers (finding F1).

## Runtime evidence (`--seed 1`)

From `probes/probe-03-coverage-cap.seed1.out` (F-001 = 40 ac, 200×809 m =
161,800 cells at 1 m; zones Z-01 20 ac, Z-02 20 ac):

| Case | coverage cellM | cells at create | `maskDetail` | `coverageNote` | fallback notices |
|---|---|---|---|---|---|
| whole-field 1 m | 1 | `null` (161,874 > cap) | `cell-cap` | `{mapState:'unavailable', reason:'cell-cap', capValue:100000}` | 1 |
| whole-field 5 m | 5 | 6,561 | `full` | `{mapState:'full'}` | 0 |
| whole-field default | 10 | 1,681 | `full` | `{mapState:'full'}` | 0 |
| one-zone 1 m (Z-01) | 1 | 81,225 | `full` | `{mapState:'full'}` | 0 |

The whole-field 1 m order's captured notice:

> `[work-orders] mask cap exceeded; falling back to permille bands: WO-001 (161874 cells over cap)`

After the fallback the order kept 2 `doneRuns` (permille bands for its 2 zones)
and acres-exact `progressPct` (72.05%). The 1 m mask path is reachable, the cap
returns null, and the fallback is logged rather than silently claiming full
cover.

## Verdict

**Pass for the cap itself, with two seam defects.**

- The cap behaves exactly as documented: at 1 m over 100,000 cells coverage
  returns null, a note fires, and progress remains acres-exact.
- **Defect F1:** the 1 m resolution is opt-in per order (`cellM: 1` arg); the
  default is 10 m and the mask geometry is a synthetic square, not the field
  grid. The two run-config toggles that would bind the mask to the real field
  geometry/polygon are dead.
- **Defect F4:** the `cell-cap` note is labelled `mapState: 'unavailable'` even
  though it degrades to the same permille bands as `run-cap`
  (`mapState: 'simplified'`).
