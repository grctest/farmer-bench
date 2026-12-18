# Stage 4 — Delegation

**Stage verdict: Partially functional.** Work-order delegation is fully wired in the engine (employment, fatigue/injury, qualification, foreman blocklist, acreage-based spend authority, proposed→queued transition, preferred-hand binding, scheduler-owned progress/fuel/wear, reassignment notice, ledger posting). Two exposure gaps remain: `delegate_work_order.manager_id` is absent from the exported schema (D-04, High), so a schema-driven agent always delegates as owner and never exercises foreman authority/spend limits; `assign_task.manager_id` is likewise absent (D-06, Medium), though a worker's standing manager is picked up from the seam.

Recorded seed/ruleset/opening/horizon: `1` / `realism_v1` / canonical `standard` / 365 days. No run executed.

## Complete trace

| Gate | Evidence |
|---|---|
| Public tool + schema | `delegate_work_order` order 120, domain `labor`, M/A/E (`delegation.ts:274–325`); exported keys `{action, fuelCents, fuelLitresPerBu, limit, notice_id, operator, operatorSkill, operator_id, order_id, owner_hours, payForSandbags, requiredDocuments, verb, wearCents, work_order_id, worker_id, dry_run}` — **no `manager_id`/`managerId`**. `assign_task` order 48.5 (`labor.ts:1113–1124`); exported keys include `task`, `worker_id`, `hours`, `instruction`/`instructionText`, `target_id`, `stop_rule`, `dry_run` but **no `manager_id`** and no `kind` (the handler accepts `task` as the alias at line 1127, so `kind` loss is harmless). |
| Registration / availability | `delegationToolEntries` spread once; `delegate_work_order.available = externalLaborAllowed(state) && employed worker exists` (`delegation.ts:280–282`); `assign_task.available = externalLaborAllowed && employed worker exists` (`labor.ts:1120–1122`). |
| Handler | `delegation.ts:285–324`: `workOrderId`, `workerId`, `managerId = manager_id || ORG_OWNER_ID` (287–290); passes `operatorQualifiedForOperation` as the qualification callback (296–298); maps `UNKNOWN_WORK_ORDER → get_work_orders`, `WORK_ORDER_NOT_QUEUED → activate_work_order`, `OPERATOR_EXHAUSTED → rest_worker`, `OPERATOR_NOT_QUALIFIED → manage_workforce` (313–321). `labor.ts:1125–1304`: `assign_task` checks employment, fatigue/injury, `canSupervise(managerId)`, `foremanCanAssign(kind)`, then calls `planChore` (1221–1253), appends an instruction audit (1288–1295) and a task ticket (1296+). |
| Engine mutation | `engine/delegation.ts#delegateWorkOrder` (823–916): rejects non-supervisor manager, unknown/terminal order, unknown/unemployed worker, `fatigue>=90`/injury/illness (`OPERATOR_EXHAUSTED`), foreman on `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` (678, 859–861) via `foremanCanAssignOrder` (686–688), over-limit orders (`APPROVAL_REQUIRED` from `withinSpendAuthority` for both manager 863–865 and worker 866–868), and unqualified hand (869–874). A `proposed` order becomes `queued` (878) and `operatorId` is stamped (879); a `WORK_ORDER_DELEGATED` notice and a once-only `work_order_delegated` operations-log entry are written (884–914). `planChore` binds hours/fatigue/pay via `choreHoursForWorkerOnDay` and `workerWithinDailyShiftCap`. |
| Scheduler / Night caller | `runScheduler` (`scheduler/index.ts:655`) prefers the delegated hand while free and qualified (1279–1292, re-checked 1355–1364) and emits `WORK_ORDER_REASSIGNED` when unavailable (1404–1415). It still owns progress, fuel and wear; `postWorkOrderCosts` (2127) posts catalog/shock-aware diesel and wear. `operatorQualifiedForOperation` (275–384) enforces employment, foreman blocklist (303–305), `workerAvailable`, daily shift cap, specialty skill floors and spend authority (356–366). |
| Persisted state / invariants | `workOrders[].status/operatorId`, `notices`, `extendedSystems.operationsLog`, `taskAssignments`, `workerSeams`. `assertDelegationState` (`invariants-extra.ts:680–751`) checks task/work-order references and bounds; work-order id high-water from `allocateWorkOrderId` (`scheduler/work-orders.ts`). |
| Observation / alert | Reassignment notice is visible through `get_notices`/`get_observation`; proposals stay visible via `withActivationView` (`tools/work-order-planning.ts`) with `enablingTool: 'activate_work_order'`; `get_task_queue`/`get_delegation_status` expose lifecycle tasks. |
| Ledger / NAV settlement | Real fuel/wear ledger postings by `postWorkOrderCosts` (`scheduler/index.ts:2127`, `machinery.ts#dieselQuoteCentsPerL`); `settleWorkerPay` (`labor.ts:399–441`) handles wage accrual/withholding; `pay_payroll` is the single cash debit (`labor-payroll.ts`). |
| Exact symbols / evidence class | `tools/registry/delegation.ts#delegate_work_order`, `tools/registry/labor.ts#assign_task`, `engine/delegation.ts#delegateWorkOrder/#FOREMAN_BLOCKED_OPERATIONS/#foremanCanAssignOrder`, `engine/workforce.ts#withinSpendAuthority`, `engine/scheduler/index.ts#operatorQualifiedForOperation/#runScheduler/#postWorkOrderCosts`, `engine/task-assignments.ts#planChore`. **source-verified**. |

## Evidence matrix

| Claim | Code | Evidence class |
|---|---|---|
| Proposed → queued with delegated hand | `delegation.ts:875–880` | source-verified |
| Employment/fatigue/injury/qualification gates | `delegation.ts:845–874`; `scheduler/index.ts:299–366` | source-verified |
| Foreman barred from spray/harvest | `delegation.ts#FOREMAN_BLOCKED_OPERATIONS:678`, `#foremanCanAssignOrder:686–688`, `scheduler/index.ts:303–305` | source-verified |
| Spend authority returns `APPROVAL_REQUIRED` | `delegation.ts:862–868`; `workforce.ts#withinSpendAuthority:977–988`, `MAX_SPEND_AUTHORITY_CENTS = 10_000_000` (68) | source-verified |
| Scheduler owns execution and prefers the hand | `scheduler/index.ts:1279–1292, 1416–1417, 2127` | source-verified |
| Reassignment notice has a live caller | `scheduler/index.ts:1404–1415` | source-verified |
| Foreman cannot be named as manager via provider schema | `exportToolSchemas()` key set lacks `manager_id`; handler defaults to owner (`delegation.ts:290`) | source-verified |
| No runtime confirmation of a delegated work order completing on a seeded farm | no dispatcher probe authorized | not re-probed |

**Findings raised in this stage:** **D-04 (High)**, **D-06 (Medium)** — see `findings-and-fixes.md`.
