# Stage 7: Invariants

Does `assertCoverageInvariants` accept sorted, non-overlapping runs and reject overlaps or out-of-range coordinates on both the permille and cell-mask paths?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `assertCoverageInvariants` (`work-orders.ts:1379-1434`) |
| Registration/availability | exported; called by `advanceWorkOrder` (`work-orders.ts:1165`, `:1292`) and the state invariant sweep (`src/farmbench/engine/state/invariants.ts:168`) |
| Handler | range + lexicographic order + overlap checks (`work-orders.ts:1396-1428`) |
| Engine mutation | none (throws on violation) |
| Scheduler/Night caller | every advance; `assertStateInvariants` each tick |
| Persisted state/invariants | rejects `doneAcres` outside `[0, acres]`, `progressPct != doneAcres/acres*100`, non-integer/empty runs, `c1 > CELL_CAP`, unordered or overlapping runs, zone progress outside 0..100 |
| Observation/alert | thrown `RangeError` fails the tick |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` |
| Evidence class | source-verified |

The same function validates both encodings: permille bands (`r0 = zone index`, `c1 ≤ 100`) and cell-mask runs (global rows/cols up to the cell cap). Ordering is lexicographic on `(r0, c0)`; same-row overlap is caught by `run.c0 < prevC1`, and cross-row overlap by `run.r0 < prevR1 && run.c0 < prevC1`. Duplicate coordinates are rejected because `ordered` requires strict `c0` increase on the same row.

One asymmetry: rows are not bounded by a cap (only `c1` is), so a malformed run with an enormous `r0` but small `c1` would pass. It cannot arise from `encodeMaskRuns` (rows < grid.rows) or permille bands (rows = zone count), so this is a hardening note, not a live defect.
