# 07 — Visible degradation

**Question:** is the cap fallback observable to the agent through state or
observation, not only in an internal log?

## Source

- The fallback note is emitted as a state effect
  (`src/farmbench/engine/scheduler/index.ts:1136-1146`), and
  `applyEffects` turns an `emit` effect into a `state.notices` entry
  (`src/farmbench/engine/effects.ts`, case `'emit'`) with
  `code: 'WORK_ORDER_MASK_FALLBACK'`.
- `buildObservation` (`src/farmbench/engine/observe.ts`) carries the notices
  and per-order `coverageNote`:
  `workOrderCoverageSlice` (`src/farmbench/engine/observe-views.ts:3027`) →
  `workOrderCoverageNote` (`work-orders.ts:1462`).
- `get_grid_status` also reports each field's `activeOrders` (id/operation/
  status/progressPct) and `dirtyZones`.
- `get_work_orders` returns the raw `WorkOrderState` rows, so
  `coverage.maskDetail` and `coverage.doneRuns` are readable there too.

## Runtime evidence (`--seed 1`)

From `probes/probe-03-coverage-cap.seed1.out`, whole-field 1 m case:

| Surface | Observed |
|---|---|
| `state.notices` (`code: WORK_ORDER_MASK_FALLBACK`) | 1, message names order + `161874 cells over cap` |
| `buildObservation().workOrders[].coverageNote` | `{mapState:'unavailable', reason:'cell-cap', capValue:100000}` |
| observation notices contain `WORK_ORDER_MASK_FALLBACK` | true |
| `state.workOrders[].coverage.maskDetail` | `cell-cap` |
| `state.workOrders[].coverage.doneRuns.length` | 2 (permille bands) |
| order status / progress | `paused_operator` / 72.05% (acres-exact) |

The 5 m, 10 m and one-zone cases show `coverageNote: {mapState:'full'}` with
zero fallback notices, so the degradation signal is specific to the capped 1 m
pass.

## Verdict

**Pass.** The mask-cap degradation is visible to the agent in two independent
places — a state notice and the per-order coverage note in the observation —
not only in an internal log.

Residual nit (part of finding F4): the note's `mapState` for `cell-cap` is
`'unavailable'`, while the mask in fact degraded to the same permille bands
reported as `'simplified'` under `run-cap`. An agent that treats `'unavailable'`
as "no map at all" will misread the fallback.
