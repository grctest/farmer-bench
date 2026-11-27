# Findings and fixes — Sorting and rasterization

Lens: deterministic order sorting, preemption, and the two coverage-mask caps work as documented and are observable to the agent.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| SR-01 | High | The 512-run fallback is effectively unreachable under the 100,000-cell cap and row-span merging | Runtime-probed + source-verified |
| SR-02 | Medium | Mask-cap fallback note is live but only indirectly visible to the agent | Source-verified |
| SR-03 | Low | Sort tie-break includes `dueDay` before `createdTick` | Runtime-probed |
| SR-04 | Low | Preemption returns `queued` + `stale`, not a paused order | Runtime-probed |
| SR-05 | Low | `assertCoverageInvariants` has a dead `prevR1` row-overlap guard | Source-verified |

## Detail

### SR-01 — The 512-run fallback is effectively unreachable under the 100,000-cell cap and row-span merging (High; Runtime-probed + source-verified)

**Evidence:**

- `src/farmbench/engine/scheduler/work-orders.ts:762-769` — `WORK_ORDER_MASK_RUN_CAP = 512`, `WORK_ORDER_MASK_CELL_CAP = 100_000`.
- `work-orders.ts:792-805` — `coverageGridForOrder` returns null above the cell cap, bounding a square grid to roughly 316 rows/columns.
- `work-orders.ts:871-903` — `encodeMaskRuns` merges vertically adjacent rows with identical spans, so a constant-progress pass collapses to at most a few runs.
- Runtime-probes: a six-zone 100-acre order at `cellM=5` (16,384 cells, 128×128) produced 1 encoded run and no note even when all six zones were set to 90% progress; attempts with more zones/cells hit the cell cap first.

**Impact:**

- The documented "512 encoded runs → permille bands with a logged fallback" path is dead in practice; only the cell-cap fallback was observed.
- Progress math stays acres-exact, so this is an observability/contract defect rather than a physics error.

**Fix:**

- Lower the run cap to a value reachable below the cell cap (for example 64) or change encoding so row spans are not merged; add a deterministic regression probe that actually crosses the run cap and asserts `WORK_ORDER_MASK_FALLBACK_NOTE`.

### SR-02 — Mask-cap fallback note is live but only indirectly visible to the agent (Medium; Source-verified)

**Evidence:**

- `src/farmbench/engine/scheduler/work-orders.ts:776-782, 1017-1038` — `noteMaskFallback` emits `WORK_ORDER_MASK_FALLBACK_NOTE` for mask/acres disagreement, runs over cap, or cells over cap.
- `src/farmbench/engine/scheduler/index.ts:951-966` — the live scheduler routes the note into `effects` as code `WORK_ORDER_MASK_FALLBACK` (comment notes only tests previously supplied the sink).
- `src/farmbench/engine/observe.ts` does not project `coverage.doneRuns`; `workOrderCoverageView` is exposed only by a verification result (`tools/registry/scheduler.ts:1024-1048`), while `get_work_orders` returns raw rows (`tools/registry/observe.ts:413-432`).

**Impact:**

- An agent can see the note in day events and raw work-order rows, but not in the compact observation, so distinguishing a cap-driven permille band from a resolution effect requires a targeted tool call.

**Fix:**

- Project a bounded `coverageMode: "cell-mask" | "permille"` plus the fallback reason into `WorkOrderObservation` and the notice stream.

### SR-03 — Sort tie-break includes `dueDay` before `createdTick` (Low; Runtime-probed)

**Evidence:**

- `src/farmbench/engine/scheduler/work-orders.ts:1216-1232` — priority desc, then `dueDay` asc, then `createdTick` asc, then id.
- `work-orders.ts:1234-1278` — enterprise round-robin within each priority bucket.
- Runtime-probe: equal-priority orders sorted `due10:tick1`, `due50:tick1`, `due50:tick1`, `due50:tick5`.

**Impact:**

- The prompt's "tie-break by created tick then id" is incomplete; earlier due dates outrank older creation ticks.

**Fix:**

- Correct the audit premise; keep `selectNextQueuedOrder` fairness rotation (`work-orders.ts:1401-1416`) documented alongside the comparator.

### SR-04 — Preemption returns `queued` + `stale`, not a paused order (Low; Runtime-probed)

**Evidence:**

- `src/farmbench/engine/scheduler/work-orders.ts:1316-1360` — `preemptForHigherPriority` calls `queueWorkOrder` and sets `stale:true` with machine released.
- The comment at 1320-1325 explicitly says no paused state is used, to avoid stranding preempted work.
- Runtime-probe: displaced order `{status:"queued", stale:true, machineId:null}`.

**Impact:**

- The prompt's "paused, marked stale and machine released" claim is stale on the status point.

**Fix:**

- Correct the audit premise and assert the queued+stale contract in a scheduler test.

### SR-05 — `assertCoverageInvariants` has a dead `prevR1` row-overlap guard (Low; Source-verified)

**Evidence:**

- `src/farmbench/engine/scheduler/work-orders.ts:1160-1192` — `prevR1` is tracked but discarded with `void prevR1`; same-row non-overlap is enforced by `run.c0 < prevC1`.
- `work-orders.ts:1174` bounds `c1` by `MAX_COVERAGE_COLS` but does not bound `r1`.

**Impact:**

- Merged runs spanning multiple rows are not checked against a row-count bound, though current producers keep them in range.

**Fix:**

- Remove the dead guard or implement the intended multi-row overlap check; bound `r1` consistently with `c1`.

## Verification method

- **Source-verified**: direct reads of the cited `src/` symbols and their live-caller chains; line numbers refer to the current checkout.
- **Runtime-probed**: Node 26 native TypeScript stripping (`node --input-type=module`, with a `bun:sqlite` loader shim where the import graph required it). No live model provider was invoked; no fixed-seed `farmbench` dispatcher run was performed because `bun` is not on PATH in this environment.
- Probes used deterministic in-process inputs only; the seed is not a factor in these pure-function probes.
