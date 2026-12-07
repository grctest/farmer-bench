# Stage: scheduler coverage invariants

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `assertCoverageInvariants` | yes | yes | hub + advance | partial | RangeError | per order | yes |
| RLE cap fallback | yes | yes | `advanceWorkOrder` | yes | logged note | per advance | yes |

## Trace

- Tool/schema: work orders are produced by scheduler tools; coverage is stored on `WorkOrderState.coverage`.
- Registration/availability: `assertCoverageInvariants` is exported from `src/farmbench/engine/scheduler/work-orders.ts:1379` and imported by the hub (`src/farmbench/engine/state/invariants.ts:42-49`). The hub wraps failures into a `TypeError` naming the order id (`invariants.ts:165-174`). It is also called after every advance (`work-orders.ts:1292`) and during merge (`work-orders.ts:1165`).
- Handler: the validator enforces `doneAcres` in `[0, orderAcres]`, `progressPct === doneAcres/orderAcres*100` (unless zero acres), integer non-empty rectangles, sorted/non-overlapping runs, `c1 <= WORK_ORDER_MASK_CELL_CAP`, and zone progress `0..100` (`work-orders.ts:1379-1434`).
- Engine mutation: `advanceWorkOrder` encodes a mask, falls back to permille bands when total cells or merged runs exceed caps, and emits `WORK_ORDER_MASK_FALLBACK_NOTE` through a caller sink (`work-orders.ts:1246-1292`). This is a logged fallback, not silent corruption.
- Scheduler/Night caller: work order advancement runs in the scheduler tick; the hub re-checks at the phase boundary.
- Persisted state/invariants: a restored snapshot is re-validated by the hub.
- Observation/alert: fallback note is caller-visible; invariant failure is a `TypeError` with the order id.
- Ledger/NAV: not applicable (physical progress only).

## Gaps

1. **Adjacent-only overlap detection** (`INV-01`). Runs are assumed sorted by `(r0,c0)`. Each run is compared only with the immediately previous run (`work-orders.ts:1396-1427`). A narrow run contained in a wide earlier run becomes the new "previous", hiding the wide run, so a later run can overlap the wide one and pass. Worked example: A `(r0=0,r1=5,c0=0,c1=10)`, B `(1,2,15,16)`, C `(2,3,5,6)` are accepted, but C overlaps A.
2. **Cell cap not actually enforced per run** (`INV-02`). Only `c1` is compared with `WORK_ORDER_MASK_CELL_CAP` (`work-orders.ts:1410`); `r1` is unbounded and the run area `(r1-r0)*(c1-c0)` is never checked. The comment at `work-orders.ts:880-881` claims "Run validation applies the cell cap directly", which the code does not do. A run `(0,1000,0,999)` is ~1e6 cells and passes.

The RLE fallback path itself is correctly wired: over-cap masks are replaced by permille bands with a note (`work-orders.ts:1256-1271`).

## Evidence class

Source-verified (file:line). Runtime not re-probed.
