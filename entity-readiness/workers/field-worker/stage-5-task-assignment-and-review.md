# Stage 5 — Task assignment and review/delegation authority

**Stage verdict: Partially functional.** Work orders bind through `TASK_KIND_SPECS`-backed chore specs and `delegate_work_order` enforces qualification through `operatorQualifiedForOperation`. `verifyTask` applies owner/foreman review and critical work fails closed at Night. The autonomy policy does not actually govern manual verification, and rejected bindings are non-destructive (source-verified). Finding `FW-08`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `delegate_work_order`, `verify_task`, `assign_report`, `get_task_queue` each registered once (source-verified) |
| Reachable | PASS | Delegation tools appear only after a hire; work order must be queued/proposed; manager must be owner/foreman (source-verified) |
| Executed | PASS | `delegateWorkOrder` updates `operatorId`, queues proposed orders, emits notice (source-verified) |
| Effective | PARTIAL | Skill/fatigue/injury gates real; foreman allowlist excludes scouting (critical) but the autonomy policy does not gate manual review (source-verified) |
| Observable + recoverable | PASS | Specific codes (`OPERATOR_NOT_QUALIFIED`, `OPERATOR_EXHAUSTED`, `APPROVAL_REQUIRED`) with enabling tools; notice on delegation (source-verified) |
| Settled + durable | PASS | Non-terminal tasks reviewable; terminal tasks immutable; failure withholding at Night (source-verified) |
| Repeatable + economical | PASS | Rejected binding returns original `state`, no hours or phantom completion (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `TASK_KIND_SPECS` drives chore skill/critical rules | `src/farmbench/engine/task-assignments.ts:40-127` | source-verified |
| `delegate_work_order` handler supplies qualification callback | `src/farmbench/tools/registry/delegation.ts:246-268` | source-verified |
| `delegateWorkOrder` gates manager, order status, worker, fatigue/injury, spend authority, qualification | `src/farmbench/engine/delegation.ts:443-511` | source-verified |
| `operatorQualifiedForOperation` skill gate and specialty/cert gates | `src/farmbench/engine/scheduler/index.ts:239-304` | source-verified |
| `verifyTask` checks supervisor and manager ownership; terminal tasks rejected | `src/farmbench/engine/delegation.ts:191-234` | source-verified |
| `FOREMAN_TASK_ALLOWLIST` omits `scouting_transect`, `spray_guard`, `harvest_support`, `night_check`, `lambing_watch` | `src/farmbench/engine/delegation.ts:286-301` | source-verified |
| Foreman may delegate most work-order operations except spray/harvest | `src/farmbench/engine/delegation.ts:303-309` | source-verified |
| Critical unreviewed work fails closed with pay withholding | `src/farmbench/engine/delegation.ts:237-283`, `src/farmbench/engine/labor.ts:125-188` | source-verified |
| `setAutonomyPolicy` only consulted by night auto-verify | `src/farmbench/engine/worker-performance.ts:190-229`, `src/farmbench/engine/delegation.ts:258-269` | source-verified |
| Rejected binding leaves state unchanged | `src/farmbench/engine/delegation.ts:454-487`; `src/farmbench/tools/registry/delegation.ts:269-290` | source-verified |
| Design expects foreman review and allowlist interaction | `lat.md/scheduler.md:51-56`; `lat.md/machinery-labor.md:49-53` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `delegate_work_order` (domain `labor`, action `delegate_work_order`, phase `M/A/E`) at `src/farmbench/tools/registry/delegation.ts:243-255`; generated schema admits `workOrderId`/`work_order_id`, `workerId`/`worker_id`, `managerId`/`manager_id`. `verify_task` at `src/farmbench/tools/registry/delegation.ts` (order before 120) admits `taskId`, `outcome`, `managerId`.
- **Registration / availability predicate.** `delegationToolEntries` spread once at `src/farmbench/tools/registry.ts`; each tool's `available` predicate requires an employed worker (`src/farmbench/tools/registry/delegation.ts:250-252` for delegation), matching the design note that delegation tools stay hidden until first hire (committed-artifact `lat.md/scheduler.md:51-56`).
- **Handler.** `delegate_work_order.invoke` at `src/farmbench/tools/registry/delegation.ts:255-290`; `verify_task.invoke` at `:214-240`.
- **Engine mutation.** `delegateWorkOrder` appends `WORK_ORDER_DELEGATED` notice with `uniqueNoticeId`, sets `operatorId` and promotes `proposed`→`queued` (`src/farmbench/engine/delegation.ts:488-511`); `verifyTask` maps task to `verified` with `reviewSource: 'manager'` and `reviewState` (`:221-233`); `reinstructTask` re-scores wording (`:384-440`).
- **Scheduler / Night caller.** `advanceDelegationNight` at `src/farmbench/engine/delegation.ts:237-283`, invoked by `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:583-614`) and by the hired-crew night path (`:676-690`); scheduler honors the delegated hand while free and qualified (committed-artifact `lat.md/scheduler.md:51-56`).
- **Persisted state + invariants.** `assertDelegationState` validates hierarchy and task lifecycle, non-negative `wastedHours`, `progressHours <= requiredHours` (`src/farmbench/engine/state/invariants-extra.ts`; committed-artifact `lat.md/invariants.md:13-18`). `appendTaskAssignment` rejects duplicate ids and bad dates.
- **Observation / alert.** `reviewBacklog` surfaces `criticalUnreviewed` task ids (`src/farmbench/engine/observe.ts:1839-1847`); `get_task_queue`/`get_delegation_status` share `delegationView` (committed-artifact `lat.md/scheduler.md:51-56`); enabling tools on rejection (`src/farmbench/tools/registry/delegation.ts:283-289`).
- **Ledger / NAV settlement.** Failed critical review withholds pay via `failedReviewWithholdingCents` and `settleWorkerPay` (`src/farmbench/engine/labor.ts:125-188`, `:169-188`); night notice names `verify_task` (`src/farmbench/engine/labor-system.ts:869-884`). No money minted on rejection.
- **Exact source symbols.** `delegateWorkOrder`, `verifyTask`, `FOREMAN_TASK_ALLOWLIST`, `FOREMAN_BLOCKED_OPERATIONS`, `operatorQualifiedForOperation`, `advanceDelegationNight`, `setAutonomyPolicy`, `assertDelegationState`.
- **Evidence class.** Engine/tool claims are **source-verified**; design lines are **committed-artifact**. No runtime probe.

## Consequence

A sub-skill or exhausted field hand cannot be bound, and a rejected binding returns the original state with no cost. A foreman cannot re-delegate scouting (critical chore) or spray/harvest work orders, matching the allowlist intent. The one gap is that `setAutonomyPolicy` changes only Night auto-verification; a foreman's manual `verify_task` is still accepted regardless of the policy. See `FW-08`.
