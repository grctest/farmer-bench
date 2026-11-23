# Findings and fixes — shared-scheduler arbiter farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/engine probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical finding was confirmed: the three scheduler helpers the prompt suspected of being advisory are all live (see "verified passes" below).

## Verified passes (suspicion refuted)

- `sortWorkOrders`, `preemptForHigherPriority`, `selectNextQueuedOrder` each have a live caller inside `src/farmbench/engine/scheduler/index.ts#runScheduler:245-684` (lines 303, 723 via `preemptQueuedOrder`, 517) with no dead duplicate. They are not advisory.
- `sortWorkOrders` **does** break ties fairly by enterprise (round-robin at work-orders.ts:1101-1128); probe `samePriorityRoundRobin` → `A1,B1,C1,A2,B2,C2`.
- `selectNextQueuedOrder` **does** account for enterprise and aging within a tier (work-orders.ts:1243-1249); probe `selectionSameTierPicks` → `A1,B1,A2,B2`.
- With finite high-priority work, low-priority orders do run (probe `progressOrder`: HIGH1/HIGH2 complete ticks 1-2, LOW active tick 3, complete tick 4).
- Dispatch settles real state: 30-day probe → ledger postings 4→59, notices 0→108, `WORK_ORDER_COMPLETE` "WO-001 complete".

---

## F1 — High: work-order creation ignores `enterpriseId`, `priority`, and `dueDay`; multi-enterprise arbitration and overdue anti-starvation are unreachable from the tool surface

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder:346-419` — `enterpriseId` defaults to `input.fieldId` (line 384), `priority` defaults to `0` (403), `dueDay` defaults to `null` (404). `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder:172-379` calls `createWorkOrder` at 336-351 and forwards none of these three fields. They are listed as accepted keys in `src/farmbench/tools/input-schema-fallbacks.ts:120,350` but no work-order handler reads them.

**Live-caller chain:** `start_work_order` (`src/farmbench/tools/registry/scheduler.ts#start_work_order:244-257`) → `createOperationWorkOrder` (registry-work-orders.ts:336-351) → `createWorkOrder` (work-orders.ts:346) → stored order. The only post-creation override is `reorder_work_order` (`registry/scheduler.ts:369-409`), which changes `priority` alone. No tool sets `enterpriseId` or `dueDay` anywhere in `src/farmbench/tools/`.

**`--seed 1` probe:** `probe-live.ts` called `start_work_order` with `enterpriseId:"AGENT_ENT_Z", priority:7, dueDay:80`; stored WO-001 had `enterpriseId:"F-001", priority:0, dueDay:null`. `reorder_work_order` then set `priority:7`, confirming priority is only settable after creation.

**Impact:** The audited capability — several enterprises in one prioritized queue, with late orders aging toward dispatch — cannot be enacted through the public tool surface. Every order is tagged with its field id, so enterprise-aware sort/selection (stages 3/5) never has distinct enterprises to arbitrate, and every order is undated so `isOverdue` (work-orders.ts:1145) is permanently false and the night overdue bump (index.ts:1058-1089) can never fire.

**Fix:** (1) Forward `enterpriseId`, `priority`, `dueDay` from tool args into `createWorkOrder` in `createOperationWorkOrder`, `createFertilizerWorkOrder`, and the per-operation creators; validate non-empty enterprise ids as work-orders.ts:366-368 already does. (2) Add `due_day` to `reorder_work_order` and a batched `prioritize_orders` tool. (3) Either consume `enterpriseId`/`dueDay` in handlers or remove them from `ALL_TOOL_ARG_KEYS`. (4) Add a probe asserting a tool-created order retains all three values.

---

## F2 — High: preemption strands the displaced lower-priority order with no working resume path

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1158-1194` writes `status:'paused_operator'`, `machineId:null`, `stale:true` on the displaced order (1182-1191). Every recovery path misses that combination: `resumeWorkOrder:553-578` throws on `machineId === null` (565-567); `index.ts#resumeWeatherPausedOrders:766-790` re-binds stale machines only for `paused_weather`/`paused_zone_blocked` (769-772); the repaired-machine recovery at 853-912 requires `pausedReason === 'machine breakdown'` **and** `machineId !== null` (858-860).

**Live-caller chain:** `runScheduler:584` → `preemptQueuedOrder:702-738` (call at 723) → `preemptForHigherPriority:723-732`. The manual tool path `activateOperationWorkOrder:725-734` calls `resumeWorkOrder(order, ...)` on the still-machine-less order, so it throws too.

**`--seed 1` probe:** `probe-preempt-strand.ts` — after preemption `{status:"paused_operator", machineId:null, stale:true, reason:"preempted by higher-priority order HIGHQ"}`; `autoResumeStatuses` was `paused_operator` on all 15 ticks; `resume_work_order` → `false/WORK_ORDER_PAUSED`, `activate_work_order` (with a fresh machine id) → `false/VALIDATION_ERROR`; final status `paused_operator`.

**Impact:** When arbitration makes room for urgent work, the low-priority order's progress is permanently destroyed rather than deferred. It neither runs nor returns to the queue; it is auto-cancelled only after `AUTO_CANCEL_PAUSED_DAYS = 21`. This is the strongest contradiction of "prioritized without starvation."

**Fix:** (1) Change `preemptForHigherPriority` to release the displaced order to `queued` (keeping `stale:true` and a reason note) so `selectNextQueuedOrder` rebinds it when high-priority work clears. (2) If `paused_operator` must be retained, extend the stale machine-rebind loop (index.ts:766-790) to include machine-less `paused_operator` orders and rebind the supplied `machine_id` onto the order before `resumeWorkOrder` in `activateOperationWorkOrder`. (3) Add a regression test that a preempted order resumes within N ticks after the urgent order clears.

---

## F3 — High: `record_farm_plan` records enterprise acreage but never queues a single work order

**File/symbol:** `src/farmbench/engine/farm-plan.ts#recordFarmPlan:94-157` — the only write is `extendedSystems.farmPlan.plans` (148-155) with `acreageByEnterprise` stored at 137/152. No `createWorkOrder` call exists in this file or in `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries:22-43`.

**Live-caller chain:** `record_farm_plan` tool → `recordFarmPlan` → `FarmPlanState.plans`; `farmPlanBudget`/`farmPlanVariance`/`farmPlanAlerts` are read-only. Grep finds no path from a plan to `createWorkOrder` or to `state.workOrders`.

**`--seed 1` probe:** `probe-live.ts` `planIntake`: `planResult:{ok:true,code:"OK"}`, `planStored:1`, `acreageByEnterprise:{corn:40,soy:30,wheat:20}`, `workOrdersBefore:0`, `workOrdersAfter:0`, `planCreatedAnyWorkOrder:false`.

**Impact:** The prompt's persona "builds a whole-farm plan, queues work orders for several enterprises" is not supported. The plan's enterprise keys share no vocabulary with work-order `enterpriseId` (which is field-derived), so the "one shared queue fed by the whole-farm plan" contract is absent rather than merely broken.

**Fix:** (1) Add `queue_farm_plan` that compiles each `acreageByEnterprise` key into a `createWorkOrder` call with `enterpriseId=key`, caller-supplied `priority`/`dueDay`, and acreage split across eligible fields. (2) If the plan is deliberately accounting-only, document that explicitly and ship an enterprise-tagged order-creation tool so the queue can still be seeded per enterprise. (3) Add a probe asserting N plan enterprises produce N queued orders.

---

## F4 — Medium: no cross-tier aging, so low-priority orders starve under sustained high-priority inflow

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency:1069-1085` places `priority` ahead of every aging signal (1073-1075); `selectNextQueuedOrder:1235-1250` always starts from `sortWorkOrders(queued)[0]` (1241). `queueWaitTicks`/`longestWaitingQueued` (1197-1226) apply only within the top tier.

**Live-caller chain:** `index.ts#runScheduler:303-305` and `:516-517` are the live consumers; night overdue bump at `:1058-1089` is the only cross-tier priority change and is gated by `isOverdue` (work-orders.ts:1140-1149), which requires `dueDay !== null`. Because F1 makes `dueDay` unsettable, the bump is unreachable.

**`--seed 1` probe:** `probe-arbitration.ts` `strictPriority`: LOW (priority 0, `createdTick:0`) stayed `queued@0%` while HIGH (priority 9, `createdTick:500`) went `active` on the synthetic machine. `progressOrder` shows LOW waits until both high orders complete (ticks 1-2) before activating on tick 3 — progress only because the high work was finite. `probe-units.ts` `selectionStrictPriority`: `lowSelectedWhileHighQueued:false`.

**Impact:** With unbounded high-priority arrivals — exactly the persona's deliberate test — there is no engine rule guaranteeing the low-priority enterprise ever gets a slot. The documented anti-starvation mechanism depends on a field the agent cannot set.

**Fix:** Add a bounded wait-age priority escalation keyed on `queueWaitTicks` (capped like `OVERDUE_BUMP_CAP`) in `compareWorkOrderUrgency` or `selectNextQueuedOrder`, independent of `dueDay`; document it in `lat.md/scheduler.md#Scheduling loop`; add a sustained-inflow probe that injects a high-priority order every tick for 25 ticks and asserts the low order completes within a bound.

---

## F5 — Medium: `autoResumeDecision` re-validation is advisory in the live night loop; `resumeConditions` do not gate auto-resume

**File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:330-384` and `#autoResumePlan:387-395` implement the documented re-validation state machine; `#resumeConditionsMet:111-143` evaluates gates.

**Live-caller chain:** `index.ts#createSchedulerSystem:1098` calls `autoResumePlan`, but the result is used only to count `plannedResumes` for telemetry (1105-1107, 1114-1116). Actual auto-resume is `resumeWeatherPausedOrders:740-915`, which checks field trafficability, machine, and operator but never calls `resumeConditionsMet`. The only decision-consuming callers are the manual tools `get_work_order_resume` (`registry/scheduler.ts:849,898`) and `resume_work_order` (`:986,1029`).

**`--seed 1` evidence:** code trace above; `probe-preempt-strand.ts` also shows a `paused_operator` order never auto-resumes, consistent with the gates being advisory for automatic carry-over. `lat.md/scheduler.md#Carry-over and resume:41` claims the gates "encode why an order can restart."

**Impact:** `set_resume_conditions` can be filed and displayed but cannot hold or release an order in the live scheduler. An agent relying on the documented re-validation to time restarts gets no behavior change.

**Fix:** Drive `resumeWeatherPausedOrders` from `autoResumePlan` decisions (resume only entries whose `decision.action === 'resume'`, cancel/hold per the decision), or call `resumeConditionsMet` with observed field conditions inside the resume loop. Respect the operator-pause and closed-window rules from `autoResumeDecision` at the same point.

---

## F6 — Medium: multi-order/multi-enterprise dispatch cannot be staged from a fresh seed-1 opening

**File/symbol:** `src/farmbench/tools/registry/leases.ts#buy_land:181` (catalog parcel purchase) and `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:705-709` (single-operator binding).

**Live-caller chain:** `buy_land` → `parcel-transfers` purchase; the opening capital is insufficient for the cheapest for-sale parcel, and the only operator is `W-owner` (`availableOperatorIds` at index.ts:918-928 always includes `W-owner` plus employed workers, of which there are none at opening).

**`--seed 1` probe:** `probe-live.ts` `liveSetup`: `buyLand → {ok:false, code:"INSUFFICIENT_FUNDS"}`, `fieldIds:["F-001"]`; second `activate_work_order → {ok:false, code:"OPERATOR_BUSY"}`, leaving WO-002 `proposed` for all 30 days with `pct:0`.

**Impact:** The persona cannot "queue work orders for several enterprises and watch which orders the scheduler dispatches" without first earning capital and hiring beyond one operator, so the lens's core experiment is gated behind unrelated economic progress.

**Fix:** (1) Lower the first for-sale parcel price / raise opening capital so a second field is reachable on day 1, or provide a starter hired hand. (2) Add `queue_operation` that creates a `queued` order without binding a machine/operator, so several enterprises can be queued immediately and the scheduler binds slots as they free. (3) Add a seed-1 regression probe that queues two enterprise orders and asserts both complete.

---

## F7 — Low: queued/proposed alert text omits enterprise identity

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:902-919` — the queued alert at 913-914 formats `priority` and `dueDay` but not `enterpriseId`; the structured row at 874-876 does include it.

**Live-caller chain:** `get_observation` tool (`registry/observe.ts#observeToolEntries:251`) → `buildObservation`; provider loop and CLI read the same view (`lat.md/tools.md#Observations`).

**`--seed 1` probe:** `probe-live.ts` `orientation.observationWorkOrderRow` contains `enterpriseId:"F-001"` and `priority:7`; the alert-format branch at 913-914 would not name the enterprise.

**Impact:** An agent reading only alerts (the compact surface) cannot tell which enterprise a queued order belongs to, weakening prioritization decisions. The full `workOrders` array still carries it, so this is cosmetic rather than blocking.

**Fix:** Add `enterpriseId` to the alert message template at observe.ts:906-914, e.g. `... queued (enterprise ${order.enterpriseId ?? order.fieldId}, priority ..., due ...) ...`.

---

## F8 — Low (adjacent): fixed-seed scripted year aborts, blocking 365-day arbitration evidence

**File/symbol:** `src/farmbench/runner/scripted.ts#runScriptedFarmYear` (per `lat.md/runner-scripts.md#Scripted farm driver:7-11`), the published reference driver.

**Live-caller chain:** `package.json:scripts.farmbench` → `src/farmbench/cli.ts#runCli` → `runRunCommand --driver scripted_farm_year` → `runScriptedFarmYear`.

**`--seed 1` probe:** `bun run farmbench run --seed 1 --driver scripted_farm_year` → exit 1, `Canonical JSON does not allow values of type undefined`, twice. The no-op driver completed 1460 ticks (`navCents:20052656`, `finalHash:5be0f980…`).

**Impact:** The documented 365-day reference/evidence path cannot be regenerated on seed 1, so no published artifact demonstrates per-enterprise dispatch progress across a full season. This is adjacent to the scheduling lens but blocks stage-8 evidence.

**Fix:** Locate the `undefined` field in the scripted settlement path, normalize it, regenerate `docs/reference/scripted-year-baseline.json` via `bun run reference:year`, verify with `bun run reference:check`, and add a per-enterprise completion rollup to the reference evidence.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Work-order creation ignores `enterpriseId`/`priority`/`dueDay`; multi-enterprise arbitration and overdue anti-starvation unreachable from tools |
| F2 | High | Preemption strands the displaced order in unrecoverable `paused_operator` (15/15 probe ticks stuck) |
| F3 | High | `record_farm_plan` stores enterprise acreage but queues zero work orders; plan and shared queue disconnected |
| F4 | Medium | No cross-tier aging → low-priority orders starve under sustained high-priority inflow |
| F5 | Medium | `autoResumeDecision` gates are advisory in the live night loop; `resumeConditions` do not gate auto-resume |
| F6 | Medium | Two-enterprise dispatch unstaged at seed-1 opening (`INSUFFICIENT_FUNDS`, `OPERATOR_BUSY`) |
| F7 | Low | Queued/proposed alerts omit enterprise identity |
| F8 | Low | Scripted seed-1 year aborts with `Canonical JSON ... undefined`, blocking reference evidence |

No Critical findings: the suspected advisory/dead comparator and preemption helpers all have live callers in `runScheduler`, verified by both code traces and `--seed 1` probes.
