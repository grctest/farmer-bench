# 05 — Cell-cap boundary

**Question:** past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return
null?

## What the code says

- `coverageGridForOrder` returns `null` when `grid.cells >
  WORK_ORDER_MASK_CELL_CAP` (`src/farmbench/engine/scheduler/work-orders.ts:
  1012`). That helper is silent.
- The only live caller, `advanceWorkOrder`, does **not** silently absorb the
  null. When the grid is null it inspects `order.coverage.cellM` and the
  computed cell count and logs a cap reason (`work-orders.ts:1328-1344`):

  - `cellM` outside 1/5/10 → `noteMaskFallback(..., 'unsupported cellM ...')`,
    `maskDetail = 'unsupported-resolution'`;
  - `cells > WORK_ORDER_MASK_CELL_CAP` → `noteMaskFallback(..., '<n> cells over
    cap')`, `maskDetail = 'cell-cap'`;
  - otherwise it still falls back to permille bands.

- `workOrderCoverageNote` maps `maskDetail` to a bounded note:
  `{ mapState: 'unavailable', reason: 'cell-cap', capValue: 100000 }`
  (`work-orders.ts:1462-1478`), and `observe-views.ts:3027-3031` attaches that
  as `coverageNote` on the observation's work-order rows.

## What the fixed-seed probe shows

`probe-01` (seed 1, F-001 = 40 acres):

| acres | cellM | grid cells | grid null? |
|---|---|---|---|
| 24 | 1 | 97,344 | no |
| 24.7 | 1 | — | yes |
| 25 | 1 | — | yes |
| 40 | 1 | — | yes |

Because the grid is `ceil(sideM / cellM)` per side, the practical threshold at
1 m is slightly below 100,000 cells (~24.6 acres), not exactly 100,000 m².

`probe-01` advances the 40-acre order 2 h at `cellM: 1`:

- `doneAcres: 24`, `progressPct: 60` (acres-exact, same as `cellM: 5/10`);
- `doneRuns: 2` (permille bands);
- `maskDetail: 'cell-cap'`;
- note: `[work-orders] mask cap exceeded; falling back to permille bands:
  WO-R1 (161874 cells over cap)`;
- `invariantError: null`.

`probe-02` and `probe-04` drive the same order through the public tool
surface (`start_work_order` with `zones: ['Z-01','Z-02'], cellM: 1`):

- While active, `get_observation` shows
  `coverageNote: { mapState: 'unavailable', reason: 'cell-cap', capValue: 100000 }`
  and `doneAcres` (`probe-04` step 1).
- On completion, `get_work_orders` returns the raw order with
  `coverage.maskDetail: 'cell-cap'`, `doneRuns: 2`, `committedZones:
  ['Z-01','Z-02']` (`probe-02` final).
- The fallback notice is persisted and readable via `get_notices`
  (`capNoticeCount: 2` across two advances in `probe-04`).

## Verdict

**Works on the live path — the cell cap is not silent.** The helper returns
null, but the scheduler detects it, logs a cap-specific note, records
`maskDetail: 'cell-cap'`, and preserves acres-exact progress and invariants.
The remaining gaps are: (a) terminal orders drop the bounded `coverageNote`
from `get_observation` (terminal statuses are filtered at
`src/farmbench/engine/observe-views.ts:7334`); (b) the cap is computed from
`order.acres` on a synthetic square rather than field geometry; (c) the
`cell-cap` note can be confused with the resolution-mismatch note (stage 6).

## Fix

1. Keep the cap check, but compute grid area from the real field geometry and
   surface `coverageNote` for terminal orders as well (e.g., a `get_work_order`
   read or an archival slice in `get_work_orders`).
2. Emit a distinct notice code for cells-over-cap (not the generic
   `WORK_ORDER_MASK_FALLBACK_NOTE`) or include the cap name and value in the
   note text so the agent can tell cell-cap from run-cap.
3. Document the ceil-based effective threshold (or reject `acres` that would
   round over the cap at the chosen `cellM`).

## Evidence

- `source-verified`: `src/farmbench/engine/scheduler/work-orders.ts:1012`,
  `:1328-1344`, `:1462-1478`;
  `src/farmbench/engine/observe-views.ts:3027-3031`, `:7333-7335`.
- `runtime-probed`: `probes/probe-01-caps-boundaries.seed1.out` (`resolution.1`,
  `cellBoundary`), `probes/probe-02-dispatcher-cap-order.seed1.out`,
  `probes/probe-04-mid-order-observation.seed1.out`.

