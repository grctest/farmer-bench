# Stage 4 — Delegation

Scope: `assign_task` and `delegate_work_order` must validate worker employment,
fatigue/injury, qualification, manager authority, task allowlists and spend limits. Verify
proposed→queued work orders, delegated-hand preference, `APPROVAL_REQUIRED`, foreman blocks
on spray/harvest, scheduler reassignment, and real fuel/wear/pay settlement.

## Verdict for this stage (post-remediation)

**Implemented and verified.** Every gate named by the prompt exists and is applied in the
engine; the paused-operator recovery hints now point at the working `resume_work_order`
path (LCF-05).

### Pre-remediation snapshot (2026-12-29)

**Functional at source level, with one recoverability defect (LCF-05).** Every gate named
by the prompt exists and is applied in the engine, not the caller. Runtime not re-probed.

## Evidence matrix — `assign_task`

| Gate | Where | Behaviour | Evidence |
|---|---|---|---|
| Registry / availability | `tools/registry/labor.ts:1132` (order 48.5); available iff `externalLaborAllowed && employed hand` | hidden until first hire | source-verified |
| Kind check | handler → `isTaskKind` | refuses unknown kind with valid list | source-verified |
| Employment | handler | `UNKNOWN_WORKER` / `VALIDATION_ERROR` | source-verified |
| Fatigue/injury | handler | `OPERATOR_EXHAUSTED` + `enablingTool: 'rest_worker'` | source-verified |
| Manager authority | `canSupervise`; `orgChart().managerId` scoping | named foreman may only direct own standing reports (`NOT_TASK_MANAGER`); owner exempt | source-verified |
| Chore allowlist | `foremanCanAssign` (`delegation.ts:695`) / `FOREMAN_TASK_ALLOWLIST` (`:682`) | foreman non-allowlisted chore → `FOREMAN_NOT_AUTHORISED` | source-verified |
| Plan | `planChore` (`task-assignments.ts:897`) | seeded attendance (`present`/`late`/`no_show`), hours from `hours`/`duration`, vague-instruction 1.5× penalty, daily 1.5× shift cap (`workerWithinDailyShiftCap`) | source-verified |
| Binding | handler | persists `taskAssignments[]`, accrues `payAccruedCents`, `fatigue`, `choreHoursToday`, morale, notice `TASK_ASSIGNED`/`TASK_VAGUE`/`TASK_NO_SHOW` | source-verified |
| Grade | `planChore` → `gradeTaskWork` (`task-assignments.ts:570`) | skill × performance × specialty; low skill/thin supervision caps quality | source-verified |
| Instruction scoring | `scoreTaskInstruction` (`task-assignments.ts:375`) | vague when short, untargeted or missing a critical stop rule | source-verified |

## Evidence matrix — `delegate_work_order`

| Gate | Where | Behaviour | Evidence |
|---|---|---|---|
| Registry / availability | `tools/registry/delegation.ts:279` (order 120); `externalLaborAllowed && employed hand` | hidden until first hire | source-verified |
| Manager authority | `delegateWorkOrder` (`engine/delegation.ts:845`) | `canSupervise`; foreman may only delegate to own report (`NOT_TASK_MANAGER`) | source-verified |
| Order status | `delegateWorkOrder` | only `queued` or `proposed`; otherwise `WORK_ORDER_NOT_QUEUED` (**this blocks paused orders — LCF-05**) | source-verified |
| Worker | `delegateWorkOrder` | employed, fatigue < 90, no injury/illness → `OPERATOR_EXHAUSTED` | source-verified |
| Foreman blocklist | `foremanCanAssignOrder` (`delegation.ts:708`), `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` | `FOREMAN_NOT_AUTHORISED` | source-verified |
| Spend authority | `withinSpendAuthority` (`engine/workforce.ts:1125`) over `delegatedJobCostCents` (`:78`, acreage proxy, `DELEGATED_JOB_BASE_COST_CENTS` floor) | `APPROVAL_REQUIRED` with `enablingTool: 'set_autonomy_policy'` | source-verified |
| Spend limit cap | `setSpendLimit` (`workforce.ts:1029`) | > `MAX_SPEND_AUTHORITY_CENTS` (10,000,000) → `AUTHORITY_EXCEEDED` | source-verified |
| Qualification | handler passes `operatorQualifiedForOperation` (`scheduler/index.ts:273`) | skill, specialty, certifications, daily cap, spray-duty clash, CDL, foreman blocklist | source-verified |
| Transition | `delegateWorkOrder` | `proposed → queued`; sets `operatorId`; emits `WORK_ORDER_DELEGATED` notice; operations-log row once | source-verified |

## Scheduler consumption

- `runScheduler` (`scheduler/index.ts:662`) prefers the bound delegate:
  `preferredOperator` = `order.operatorId` if still free/qualified, else the next qualified
  hand. On substitution it emits `WORK_ORDER_REASSIGNED` (`scheduler/index.ts:1434`).
- The scheduler still owns progress, fuel and wear; the delegation helper never advances an
  order.
- `postWorkOrderCosts` (`scheduler/index.ts:2152`) posts fuel/wear ledger entries only once
  per order phase tick; on-board-tank machines post wear only so fuel is not double-booked.
- Worker pay accrues through `updateWorkerDay`/`settleWorkerPay`, not in `delegateWorkOrder`.

## Gaps

- **LCF-05 (Medium):** `delegate_work_order` rejects `paused_operator` orders, yet the
  observation alert (`observe-views.ts:7534-7544`) and the scheduler pause notice
  (`scheduler/index.ts:948`) tell the agent to use `delegate_work_order`. Recovery actually
  requires `resume_work_order` with a qualified `operatorId`. See findings.
- `delegatedJobCostCents` is an acreage proxy, not actual settlement — a "cost" gate only.
  It is not a money mint: it never posts to the ledger.
- No `delegate_work_order` path can bind a foreman to spray/harvest: the scheduler's
  `operatorQualifiedForOperation` repeats the same `FOREMAN_BLOCKED_OPERATIONS` check.

## Runtime status

Not re-probed.

