# Stage 2 — Qualification for a flower cut

Verdict: **Not functional**. No flower-cut operation exists in `WORK_ORDER_OPERATIONS:16`, no operation→specialty mapping exists for it, and a generic `machine_operator` cannot be shown to qualify for a stem cut.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No `cut_flowers` operation or qualification value |
| Reachable | Fail | No operation for a worker to be qualified against |
| Executed | Fail | `operatorQualifiedForOperation:270` cannot decide flower qualification |
| Effective | Fail | `workerSkillFactor:1114` cannot change a flower cut rate |
| Observable and recoverable | Fail | No unqualified-crew rejection |
| Settled and durable | Fail | No qualified-crew stamp on a cut |
| Repeatable and economical | Fail | No second qualified cut |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Work-order operations are closed | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16` | No flower cut | source-verified |
| Mapping is closed | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234` | 18 operations; no flower key | source-verified |
| Qualification gate is live | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:270` | Rest/skill/cert/spend checks for known operations | source-verified |
| Skill factor is live | `src/farmbench/engine/workforce.ts#workerSkillFactor:1114` | Settlement skill pricing; no cut branch | source-verified |
| Field-work skill floor is published | `scheduler/index.ts#FIELD_WORK_MIN_SKILL` | Applies to mapped field operations | source-verified |
| Design intent requires specialty mapping | `lat.md/scheduler.md:35`, `lat.md/machinery-labor.md:57` | Qualification documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower operation argument.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `createOperationWorkOrder` cannot build a flower order.
4. **Engine mutation.** `operatorQualifiedForOperation:270` never evaluates a flower cut.
5. **Scheduler / Night caller.** No flower work order to dispatch.
6. **Persisted state + invariants.** No flower qualification stamp.
7. **Observation / alert.** No unqualified-worker notice.
8. **Ledger / NAV settlement.** No qualified cut wage.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCREW-03 (High). Fix: add `cut_flowers` to `WORK_ORDER_OPERATIONS:16`, add a `flower_cutter` specialty to `WORKER_SPECIALTIES:29`, map it in `SPECIALTY_FOR_OPERATION:234`, and make `workerSkillFactor:1114` affect cut rate/grade. See `findings-and-fixes.md`.
