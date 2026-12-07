# Stage 7 - Negative probe

Assign an unqualified or fatigued operator; does the order stay queued, not bound?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `activate_work_order` / `resume_work_order` and auto-dispatch. |
| Registration/availability | Registered scheduler tools (`src/farmbench/tools/registry/scheduler.ts:392-414`, `1370-1403`). |
| Handler | Manual resume refuses with `OPERATOR_EXHAUSTED` when `operatorQualifiedForOperation` is false (`1350-1368`); dispatch leaves the order queued when no qualified operator is found (`src/farmbench/engine/scheduler/index.ts:1186-1289`). |
| Engine mutation | None on refusal; order stays `queued`/`paused`. |
| Scheduler/Night caller | Same gate shared by both paths. |
| Persisted state/invariants | No binding written on refusal. |
| Observation/alert | `CAPACITY_SHORTFALL` notice naming `hire_contractor`; tool error code. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/tools/registry/scheduler.ts` resume handler; `src/farmbench/engine/scheduler/index.ts` dispatch loop. |
| Evidence class | source-verified; runtime not re-probed. |

## Trace

Source arithmetic proves the negative case: if no operator in `operatorIds` passes the predicate, `operatorId` stays `undefined`, the dispatch branch `continue`s without calling `reserveWorkOrder`, and the order remains `queued`. The manual handler returns before `resumeWorkOrder`. The probe was not executed at runtime (no dispatcher run authorized).

This stage is functional.
