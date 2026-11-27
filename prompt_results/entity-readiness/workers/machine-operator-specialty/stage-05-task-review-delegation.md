# Stage 5 — Task assignment, review and delegation

**Gate result: Exposed PASS · Reachable PASS · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PASS.**

Work orders bind a machine and operator through `SPECIALTY_FOR_OPERATION` / `operatorQualifiedForOperation`, and the qualification gate is re-evaluated every tick for already-bound operators. Rejected activations return the unmodified state (no fuel/hours/crop minted) and `invokeBatch` can roll a whole round back. The stage is partial because the re-checked gate itself is weak (stage 3 finding `F-01`) and the prompt's premise about `TASK_KIND_SPECS` is false: field operations are not task kinds. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `start_work_order`, `activate_work_order`, `verify_field`, `pause_work_order`, `resume_work_order` (`tools/registry/scheduler.ts:272,291,514,359,1090`) | `scheduler`, `M/A/E` | `schedulerToolEntries` at `registry.ts:133` | `workOrderId` required with aliases; `machineId`, `operatorId`, header and combine-setting keys in fallback |
| `assign_report`, `verify_task`, `get_org_chart`, `get_task_queue`, `delegate_work_order` (`tools/registry/delegation.ts`) | `operations`/`labor` | `delegationToolEntries` at `registry.ts:174` | generated schema with `workerId`, `managerId`, `taskId`, `workOrderId`, `outcome` |
| `assign_task` (`tools/registry/labor.ts:728`) | `labor` | labor group | generated schema includes `workerId`, `kind`, `instructionText` |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `TASK_KIND_SPECS` is a chore vocabulary (night_check, harvest_support, ditch_mowing, …) with `minSkill`/`critical` — it does **not** enumerate till/plant/harvest work orders | `engine/task-assignments.ts:40-127` | source-verified |
| Machine-operator chores are mapped by `SPECIALTY_TASK_REQUIREMENTS` (`harvest_support`, `ditch_mowing`) with ±0.1 skill multiplier | `engine/task-assignments.ts:403-428` | source-verified |
| Work orders bind through `SPECIALTY_FOR_OPERATION` | `engine/scheduler/index.ts:208-228` | source-verified |
| `operatorQualifiedForOperation` re-checked at activation and every tick | `engine/scheduler/index.ts:513-547,759-839,1044,1293`; `tools/registry-work-order-activation.ts:562-570` | source-verified |
| `reliabilityScoreFor` drives dependability; `noShowProbFor` drives attendance | `engine/task-assignments.ts:381-400` | source-verified |
| `ORG_OWNER_ID = 'W-owner'` governs delegation authority | `engine/delegation.ts:29,52-99`; `tools/registry/delegation.ts:44,75,230` | source-verified |
| Rejected activation returns unmodified `state` (no fuel/hours/crop minted) | `tools/registry-work-order-activation.ts:98-159,216-264,561-609` (`return { state, code, ... }`) | source-verified |
| Transactional multi-call rollback | `runner/session-snapshot.ts#snapshotSessionMutable/restoreSessionMutable`; `runner/dispatcher.ts#invokeBatch` | source-verified |
| Contractor synthetic harvest/till orders bypass operator/header/setting gates | `tools/registry/machinery.ts:1240-1316` | source-verified |

## Full trace

1. **Public action:** `start_work_order` → proposed; `activate_work_order` → bound/queued; `delegate_work_order` → delegated-hand preference; `verify_task` → manager review.
2. **Registration/availability:** all non-placeholder; delegation tools gated by employed-worker/domain predicates (`registry.ts:498`).
3. **Validation/normalization:** closed fallback schemas; `workOrderId` required; `normalizeToolArgKeys` maps `work_order_id` → `workOrderId`.
4. **Handler:** `createOperationWorkOrder` (`tools/registry-work-orders.ts`), `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:90`), `verifyTask` (`engine/delegation.ts`).
5. **Engine mutation:** `workOrders[]` status/binding; `taskAssignments[]` status/reviewState; `workerSeams` reliability/performance; on success only — `status: 'active'` before fuel/wear/crop effects.
6. **Scheduler / Night caller:** `runScheduler` active loop (`:468-679`) re-checks qualification, field, machine; auto-dispatch (`:711-858`) prefers delegated hand then first qualified operator; Night `advanceDelegationNight` (`engine/delegation.ts:237`) fails critical unreviewed work closed.
7. **Persisted state + invariants:** bound machine/operator uniqueness (`invariants.ts:842`); active/reserved orders must bind both ids (`:461-466`); task lifecycle bounds (`invariants-extra.ts#assertDelegationState`).
8. **Observation / alert:** `get_task_queue`, `get_delegation_status` derive supervisors from `delegationView`; observe `work_order` / `paused_operator` alerts name `activate_work_order` and `repair_machine` (`engine/observe-alerts.ts:1499`).
9. **Ledger / NAV settlement:** rejected orders consume nothing; successful completion posts fuel/wear through `postWorkOrderCosts` (`scheduler/index.ts:1212`) and crop value through `applyCropWorkOrderCompletion` → lot → sale → cash/NAV.

## Gaps carried to `findings-and-fixes.md`

- `F-01` (carried) — "re-check at execution" is real, but the predicate it re-checks is optional-specialty/0.5-skill.
- `F-03` — contractor synthetic orders are marked `complete` at creation and bypass this whole binding/review path.
- `F-11` (Low) — prompt premise that `TASK_KIND_SPECS` includes each mapped machine operation is false; correct symbol is `SPECIALTY_TASK_REQUIREMENTS`.
