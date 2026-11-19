# 03 — Delegation and worker-operations integration

Findings D-01…D-09. Scope: can an AI hire, delegate field/livestock work, verify it, and get it settled into state and worker performance over a year? Farmer home life and succession are excluded.

## The intended loop (docs)

`[[scheduler#Work scheduling#Supervisor hierarchy]]` and `[[machinery-labor#Worker skill, authority, and standing rosters]]` describe: hire workers → assign reports to foremen → create work orders → `delegate_work_order` to a qualified hand → scheduler owns progress/fuel/wear → `verify_task` → Night settlement → worker performance. `[[tool-catalog#Tool catalog#Machinery and labor]]` lists the tools.

The loop is implemented, but several seams break it.

## D-01 — `advanceDelegationNight` discards standing-duty results (High)

**Evidence.** `engine/delegation.ts:210` computes `const seeded = advanceStandingDuties(state, seed)` and reads `const tasks = seeded.taskAssignments`. When any task is overdue, the function returns `{ ...state, taskAssignments: advanced }` at `:247` — **not** `{ ...seeded, ... }`. Every other change from `advanceStandingDuties` (duty materialisation, seeded attendance) is silently dropped on exactly the nights when tasks advance.

**Impact.** Standing duty rosters (`[[machinery-labor#Worker skill, authority, and standing rosters]]`) intermittently fail to produce work or pay. Because the loss is conditional, it will look like random absenteeism to the agent.

**Fix.** Change line 247 to `return changed ? { ...seeded, taskAssignments: advanced } : seeded;`. Add a test that books a due standing duty and an overdue lifecycle task on the same Night and asserts both effects survive.

**Lat.md refs:** `[[machinery-labor#Worker skill, authority, and standing rosters]]`, `[[scheduler#Work scheduling#Supervisor hierarchy]]`.

## D-02 — Delegated operators are erased by queue and activation paths (High)

**Evidence.**
- `engine/delegation.ts:401-457` (`delegateWorkOrder`) stamps `operatorId` on `queued|proposed` orders but does not change status or create a task ticket.
- `engine/scheduler/work-orders.ts:481-493` `queueWorkOrder` sets `operatorId: null` (`:490`).
- `tools/registry-work-order-activation.ts:73-85` only preserves `operatorId` when `status === 'reserved'`; otherwise it requires a fresh `operatorId` or returns `NO_OPERATOR`.
- `engine/scheduler/index.ts:415-416` only scans `status === 'queued'`; nothing transitions `proposed → queued` during the Night pass.
- `scheduler/index.ts:457-468,511-530` may override the preferred operator; pause/preempt paths clear it (`work-orders.ts:518`, `carry-over.ts:218-219`).

**Impact.** A delegated `proposed` order is inert; a delegated `queued` order loses its operator as soon as the agent queues/re-activates it; a delegated harvest/spray order may silently go to someone else. `[[scheduler#Work scheduling#Supervisor hierarchy]]` promises "auto-dispatch prefers the delegated hand" — that promise is conditional and fragile.

**Fix.**
1. Preserve `operatorId` in `queueWorkOrder` and honour it in activation for `proposed/queued` too.
2. Add `delegate_work_order` transition `proposed → queued` (with spend/qualification checks) or reject `proposed` explicitly with a reason code.
3. Emit a `WORK_ORDER_REASSIGNED` notice when the scheduler overrides a delegated operator, so the agent sees it.

**Lat.md refs:** `[[scheduler#Work scheduling#Supervisor hierarchy]]`, `[[tool-plumbing#Tool plumbing#Work-order variants]]`.

## D-03 — Vague instructions create a state that fails a Night invariant (High)

**Evidence.** `engine/task-assignments.ts:673-675` multiplies effective hours by 1.5 for vague instructions; `tools/registry/labor.ts:617-622` stores `progressHours = effectiveHours` and `requiredHours = requestedHours`. `state/invariants-extra.ts:511-517` rejects `progressHours > requiredHours`. Invariants run on every tick (`tick.ts:91-93`), on Night close (`facade.ts:263-268`), and on restore (`facade.ts:208`).

**Impact.** A single vague `assign_task` can poison the run until the next invariant check throws — a harness failure rather than an agent-visible rejection. `[[engine-support#Engine support utilities#Timing and task assignment]]` describes the penalty but not the invariant conflict.

**Fix.** Store `progressHours = min(effectiveHours, requiredHours)` and record the vagueness penalty as a separate field (`instructionPenaltyHours`) that hours/pay accounting reads; alternatively exempt the documented 1.5× case in `assertDelegationState`. Add a property test that any `assign_task` result passes `assertStateInvariants` immediately.

**Lat.md refs:** `[[engine-support#Engine support utilities#Timing and task assignment]]`, `[[invariants#Invariants#Foundation and extra]]`.

## D-04 — Dead task statuses and no grading path for `done` (Medium)

**Evidence.** `state/foundation-seams.ts:371-378` declares `offered` and `in_progress`; no tool or engine path writes them (`grep` across `src/farmbench` finds only the declarations and invariant cases). `worker-performance.ts:195-202` scores only `verified`, `failed`, `refused`, while `advanceDelegationNight` resolves ordinary work to `done` (`delegation.ts:237-245`). `delegationQuality` (`worker-performance.ts:46-61`) counts `done`/`in_progress` at 0.5, so the two metrics disagree.

**Fix.** Either implement the two statuses in `assign_task`/`advanceDelegationNight` or remove them from the union and invariants; score `done` tasks with the actual `gradeTaskWork` outcome (see D-08) instead of a constant.

**Lat.md refs:** `[[machinery-labor#Worker performance and coaching]]`, `[[state-seams#State seams#Herds, community, and compliance]]`.

## D-05 — `verify_task` can retroactively verify failed/refused work (Medium)

**Evidence.** `engine/delegation.ts:169-203` sets `status:'verified'` for any ticket with a status, with no guard on `failed`/`refused`; `reinstructTask` (`:358-397`) resets any existing task to `accepted`.

**Impact.** The agent can erase a failed critical task's performance consequence by verifying it, undermining `[[scheduler#Work scheduling#Supervisor hierarchy]]`'s "critical unreviewed work fails closed" rule.

**Fix.** Reject `verify_task` on `failed`/`refused`/`done` with a stable code (`TASK_NOT_REVIEWABLE`); make `reinstruct_task` only rewrite `instruction`-stage tickets.

**Lat.md refs:** `[[scheduler#Work scheduling#Supervisor hierarchy]]`, `[[error-model#Error model#Tool result codes]]`.

## D-06 — Three instruction scorers and three worker-quality numbers (Medium)

**Evidence.**
- `engine/task-assignments.ts:305-333` `scoreTaskInstruction` (≥4 words **and** ≥16 chars, target, critical stop rule).
- `engine/task-assignments.ts:339-350` `scoreWorkInstruction` (wording only).
- `runner/delegation.ts:87-95` `scoreDelegationInstruction` (≥4 words **or** mentions an id).
- Quality numbers: `task-assignments.ts:353-363` `reliabilityScoreFor` (default 0.85), `worker-performance.ts:37-39` `performanceScore` (default 0.85), `worker-performance.ts:46-61` `delegationQuality`. `workforce.ts:511-522` reads one, `task-assignments.ts:709` reads another.

**Impact.** The same instruction can be "specific" in a delegation record and "vague" in an engine audit (`tools/registry/labor.ts:604`, `engine/delegation.ts:371-385`). `[[runner-scripts#Scripted runs and runners#Delegation and detection]]` and `[[machinery-labor#Worker performance and coaching]]` each describe a different scorer.

**Fix.** Make `engine/task-assignments.ts#scoreTaskInstruction` the single implementation; have `runner/delegation.ts` and spray-ticket terms call it with scope-specific options. Derive `delegationQuality`, `performanceScore`, and `reliabilityScoreFor` from one `workerQuality` field.

**Lat.md refs:** `[[runner-scripts#Scripted runs and runners#Delegation and detection]]`, `[[engine-support#Engine support utilities#Timing and task assignment]]`, `[[machinery-labor#Worker performance and coaching]]`.

## D-07 — Fresh farm cannot delegate, and the prompt does not say why (Medium)

**Evidence.** Opening state has no `labour`/`workerSeams`/`taskAssignments` (`engine/scenario.ts:404-452`); the owner is a synthetic id (`engine/delegation.ts:22`) not in `labour.workers`. `assignReport`, `verifyTask`, `delegateWorkOrder`, and `assign_task` all reject unknown/unemployed workers (`delegation.ts:144-147,175-180,421-424`; `registry/labor.ts:503-515`). None of these tools declares `prerequisite` or `available()`, so they appear usable on day 1.

**Impact.** An agent burns early rounds trying to delegate before hiring, in the most valuable planting window.

**Fix.** Add `available: (state) => (state.labour?.workers.length ?? 0) > 0` to delegation/chore tools and include `hire_worker` in the rejection data; show a one-line "crew: 0 hired — hire to delegate" hint in `buildObservation`.

**Lat.md refs:** `[[scheduler#Work scheduling#Supervisor hierarchy]]`, `[[tool-catalog#Tool catalog#Machinery and labor]]`.

## D-08 — `gradeTaskWork` outcome is computed but never persisted (Medium)

**Evidence.** `engine/task-assignments.ts#gradeTaskWork` is called only at `:707`; `tools/registry/labor.ts:745` returns it in tool data. `state/foundation-seams.ts:360-388` `TaskAssignmentState` has no `workQuality` field, so the grade is lost; `advanceWorkerPerformanceNight` uses constant-derived scores instead (`worker-performance.ts:212-219`).

**Impact.** `[[machinery-labor#Worker performance and coaching]]` claims performance is "scored from `gradeTaskWork` outcomes"; in fact actual work quality never reaches the score. Delegation quality is decorative.

**Fix.** Persist `workQuality` on the task seam, include it in `assertDelegationState`, and have `advanceWorkerPerformanceNight` read it. Update `lat.md/machinery-labor.md` line 53 accordingly.

**Lat.md refs:** `[[machinery-labor#Worker performance and coaching]]`, `[[state-seams#State seams#Herds, community, and compliance]]`.

## D-09 — Two delegation modules and two overlapping task-list views (Medium)

**Evidence.** `runner/delegation.ts:1-9,166-220,256-338` writes `state.delegation.records` (sub-agent instruction evidence); `engine/delegation.ts:21-28,139-457` writes `workerSeams`, `taskAssignments`, `workOrders`. `tools/registry/advanced-systems.ts#get_delegation_status` (`:135-184`) merges both, but its `supervisors` field lists only employed foremen (`:167-169`) while `engine/delegation.ts#orgChart` (`:86-105`) includes the owner. `get_task_queue` (`tools/registry/delegation.ts:98-119`) returns a different shape for overlapping task data.

**Impact.** Two "delegation status" views disagree about who supervises whom; an agent may act on a wrong org chart.

**Fix.** Derive both views from `orgChart` + `taskAssignments`; keep `state.delegation.records` as evidence-only and label it as such in the tool output. Document the split in `[[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]`.

**Lat.md refs:** `[[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]`, `[[tool-catalog#Tool catalog#Machinery and labor]]`.

## What works (for balance)

- `assign_task` → `planChore` → state mutation → `verify_task` → `advanceDelegationNight` → `advanceWorkerPerformanceNight` is a complete, invoked chain (`tools/registry/labor.ts:462-755`, `labor-system.ts:870-886`).
- All 14 `TASK_KINDS` have matching `TASK_KIND_SPECS` (`foundation-seams.ts:79-96`, `task-assignments.ts:40-127`); no orphan kind.
- Foreman task allowlist and owner-only safety gates are explicit (`delegation.ts:251-266`).
- Work-order delegation is preference-honoured by the scheduler when the operator is free and qualified (`scheduler/index.ts:457-468`), subject to D-02.
