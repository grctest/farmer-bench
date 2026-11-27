# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Stage verdict: Partially functional.** Specific, non-destructive rejection codes and recovery paths exist for no-show, injury, exhaustion, sub-skill work, failed review and gate rejection. Pending soil tests are field state, so a worker quitting cannot lose them. The dominant failure remains fatigue lockout with no nightly recovery (`FW-02`), and injured-on-leave hands never clear their injury (`FW-07`).

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `verify_task` registered once (source-verified) |
| Reachable | PASS | Rejections are state-derived; enabling tools returned on key codes (source-verified) |
| Executed | PASS | `rollTaskAttendance` seeded no-show/late; `rollInjury` at night; quit lottery at floor (source-verified) |
| Effective | PARTIAL | Rejections do not mint cash; fatigue cap rejects specifically, but no recovery (source-verified) |
| Observable + recoverable | PARTIAL | Blockers/clarifications/refusals recorded and visible; no hired-hand rest tool (source-verified) |
| Settled + durable | PASS | Failed critical pay withheld once, notice names `verify_task`; wages survive quit (source-verified) |
| Repeatable + economical | FAIL | No-show/injury/fatigue accumulate without a general recovery path (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `noShowProbFor` reads seam or 1−reliability | `src/farmbench/engine/task-assignments.ts:393-401` | source-verified |
| Seeded no-show then late roll | `src/farmbench/engine/task-assignments.ts:475-516`, `:760-787` | source-verified |
| No-show chore returns `NO_SHOW` with zero pay/fatigue | `src/farmbench/tools/registry/labor.ts:768-787`, `:1027-1047` | source-verified |
| Injury and fatigue ≥90 reject chore/delegation binding | `src/farmbench/tools/registry/labor.ts:782-795`; `src/farmbench/engine/delegation.ts:472-474` | source-verified |
| Failed critical work fails closed at Night and withholds pay | `src/farmbench/engine/delegation.ts:237-283`; `src/farmbench/engine/labor.ts:125-188` | source-verified |
| Sub-skill binding returns `INSUFFICIENT_SKILL` / `OPERATOR_NOT_QUALIFIED` | `src/farmbench/engine/task-assignments.ts:709-719`; `src/farmbench/engine/delegation.ts:482-487` | source-verified |
| Vague-instruction overrun recorded as `wastedHours` with `TASK_VAGUE` notice | `src/farmbench/tools/registry/labor.ts:897-911`, `:986-992` | source-verified |
| Ramp capacity shortfall is not detectable in capacity | `src/farmbench/engine/scheduler/capacity.ts:80-109` | source-verified |
| Quits set `employed=false`, wages remain payable | `src/farmbench/engine/labor-system.ts:814-846` | source-verified |
| Soil tests persist on field, independent of worker | `src/farmbench/engine/state/field-state.ts:41`; `src/farmbench/tools/registry/field-work.ts:784` | source-verified |
| Two-way task messages bounded | `src/farmbench/engine/delegation.ts:311-440` | source-verified |
| Design expects specific, non-minting rejection paths | `plan-prompt/workers-04-field-worker.md:63` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** Two-way task tools in `src/farmbench/tools/registry/delegation.ts` (generated schemas admit `taskId`, `message`, `taskSeq`); `assign_task`, `delegate_work_order`, `verify_task`, `get_task_queue`, `get_delegation_status`.
- **Registration / availability predicate.** Each registered once; delegation tools gated by employed worker; terminal tasks cannot be re-reviewed (`src/farmbench/engine/delegation.ts:203-210`).
- **Handler.** `assign_task.invoke` returns early with `state` unchanged on UNKNOWN_TASK/UNKNOWN_WORKER/exhaustion/not-employed/manager errors (`src/farmbench/tools/registry/labor.ts:737-807`); `delegate_work_order.invoke` maps rejection codes to enabling tools (`:269-290`).
- **Engine mutation.** `rollTaskAttendance` (`src/farmbench/engine/task-assignments.ts:479-516`), `rollInjury` (`src/farmbench/engine/labor-system.ts:109-167`), quit lottery (`:817-846`), `settleWorkerPay` withholding (`src/farmbench/engine/labor.ts:125-167`); `refuseTask`/`reinstructTask` patch only non-terminal tasks (`src/farmbench/engine/delegation.ts:366-440`).
- **Scheduler / Night caller.** `advanceDelegationNight` closes overdue critical tasks (`src/farmbench/engine/delegation.ts:237-283`), invoked by `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:583-614`).
- **Persisted state + invariants.** `TaskAssignmentState.status` terminal set, `reviewState`, `wastedHours >= 0`, `progressHours <= requiredHours` validated by `assertDelegationState` (committed-artifact `lat.md/invariants.md:13-18`); `WorkerState.injury/resignedDay` persist.
- **Observation / alert.** `TASK_NO_SHOW`, `WORKER_INJURY`, `WORKER_QUIT`, `CRITICAL_TASK_REVIEW_FAILED` notices (`src/farmbench/tools/registry/labor.ts:986-992`; `src/farmbench/engine/labor-system.ts:792-799`, `:837-844`, `:870-884`); `reviewBacklog` in observation.
- **Ledger / NAV settlement.** No cash minted on rejection; withheld pay escrowed in `withheldPayCents`, released only after successful `verify_task` and next settlement (`src/farmbench/engine/labor.ts:145-166`).
- **Exact source symbols.** `noShowProbFor`, `rollTaskAttendance`, `rollInjury`, `resignationRisk`, `workerAvailable`, `refuseTask`, `reinstructTask`, `advanceDelegationNight`, `settleWorkerPay`, `failedReviewWithholdingCents`.
- **Evidence class.** All **source-verified** except the design line (**committed-artifact**). No runtime probe.

## Consequence

Guard paths fail safely and specifically: sub-skill, vague, exhaustion, injury, no-show and failed review all return distinct codes without cash or phantom completions, and field-bound soil-test records are not lost on quit. Two recovery gaps remain: no ordinary fatigue recovery (`FW-02`) and a frozen injury clock while on approved leave (`FW-07`). See also `FW-06` for the misleading ramp/pay readout that hinders planning around these gates.
