# Stage 2: Availability

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Worker availability | `labor.ts#workerAvailable` (452-463) | source-verified | Guarded |
| Ill hand excluded | `worker.illness === undefined` (456) | source-verified | Guarded |
| Active order paused | `scheduler/index.ts` (800-817) | source-verified | Guarded |
| Work hours zeroed while ill | `labor-system.ts` (733) | source-verified | Guarded |
| Duration persisted | `WorkerIllnessState` on worker seam; `state-seams.md:19` | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: assignment/dispatch tools consume the same predicate.
- **Registration/availability**: `workerAvailable` is the single availability gate.
- **Handler**: returns false for injured, ill, time-off, exhausted or over-shift hands.
- **Engine mutation**: none; it is a predicate.
- **Scheduler/Night caller**: the scheduler re-checks the bound hand every tick and pauses the order with reason `operator_exhausted` when the hand becomes ill.
- **Persisted state/invariants**: illness persists across phases until the Night decrement.
- **Observation/alert**: paused order + `WORK_ORDER_REASSIGNED` when a different operator is assigned.
- **Ledger/NAV**: an ill hand accrues no work hours (`rawHours` is zeroed), so no wage is earned for work not done.
- **Source symbol file:line**: `src/farmbench/engine/labor.ts:452-463`; `src/farmbench/engine/scheduler/index.ts:800-817`.
- **Evidence class**: source-verified.

Runtime not re-probed.
