# Findings and fixes — shared-scheduler arbitration

**Verdict: READY-WITH-GAPS.** Every finding is **source-verified** in this
checkout and cites a file/symbol pair with its live-caller chain. The suspected
dead/advisory seam in the prompt (a strict comparator that ignores enterprise
identity, with advisory-only preemption) is **not present**: `sortWorkOrders`
round-robins enterprises, `selectNextQueuedOrder` has a 40-tick starvation
escape, and `preemptForHigherPriority` is called from a live tick. What remains
are tool-surface and fairness-quality gaps.

**Runtime probing:** none. No test, dispatcher probe, `--seed 1` run, or live
model call was executed (operator constraint). No finding relies on a runtime
probe.

Counts: **High 2 · Medium 3 · Low 1**.

---

## High

### F1 — No public tool sets a work order's enterprise identity (multi-enterprise arbitration degenerates to per-field)

- **Evidence:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
  (lines 822–1286) builds the order at 1262–1286 and passes neither `priority`
  nor `enterpriseId`; `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`
  defaults `enterpriseId: input.enterpriseId ?? input.fieldId` (line 623; empty
  value rejected at 605–607). A `src/farmbench/tools` grep finds `enterpriseId`
  only in `input-schema-fallbacks.ts` (alias/closed-key list) and
  `registry/diversification.ts#retire_enterprise` — no work-order tool reads it.
- **Live caller chain:** `field-work tool → createOperationWorkOrder
  (registry-work-orders.ts:322/1814/2273/2424/2474/2642) → createWorkOrder
  (work-orders.ts:585) → sortWorkOrders (work-orders.ts:1578) →
  runScheduler (index.ts:738, 1744)`. The comparator's enterprise key is
  literally `fieldId` for every agent-created order.
- **Impact:** the persona cannot submit "two enterprises on one field" as two
  queue identities, and per-enterprise fairness reporting is impossible from
  the tool surface — the comparator's enterprise round-robin is reachable only
  to direct engine callers.
- **Fix:** add `enterpriseId`/`enterprise_id` to the work-order tool schemas
  (or the `COMMON_TOOL_ARG_KEYS` set in `tools/input-schema-fallbacks.ts`), read
  it in `createOperationWorkOrder` via `stringArgAny`, pass it into
  `CreateWorkOrderInput`, and echo it in the result `data`. Keep the
  `createWorkOrder` non-empty validation. Alternatively, if field-scoping is
  deliberate, state in `lat.md/scheduler.md#Work orders` that queue "enterprise"
  means `fieldId` unless an engine caller supplies `enterpriseId`.

### F2 — `selectNextQueuedOrder` collapses `sortWorkOrders`' enterprise round-robin to the head enterprise

- **Evidence:** `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`
  (1559–1603) deliberately interleaves enterprises within a priority bucket
  (grouping at 1575–1586, cursor deal at 1587–1600). `#selectNextQueuedOrder`
  (1731–1753) keeps only `sortWorkOrders(queued)[0]` and then filters to orders
  with the **head's** `(enterpriseId ?? fieldId)` (1744–1752), discarding the
  interleaving.
- **Live caller chain:** `createSchedulerSystem (index.ts:2282) → runScheduler
  → queued while-loop (index.ts:1240–1509) → selectNextQueuedOrder (index.ts:1241)
  → sortWorkOrders (work-orders.ts:1744)`. Within a tick the head's enterprise
  is drained first at a given priority; a second same-priority enterprise waits
  until the 40-tick escape (F5) or the first enterprise is exhausted.
- **Impact:** equal-priority enterprises do not get the round-robin the docs
  imply (`lat.md/scheduler.md#Scheduling loop`, line 63, "Dispatch order comes
  from deterministic `sortWorkOrders` priority"); fairness between same-priority
  enterprises rests solely on the starvation escape.
- **Fix:** pass the once-sorted array into the queued loop and consume it in
  order, or keep per-enterprise cursors in `runScheduler` so each same-priority
  enterprise gets one slot before any gets a second. Add a `WORK_ORDER_SELECTED`
  effect with `{ orderId, reason }` to make the decision observable.

---

## Medium

### F3 — Priority is unbounded and only settable after creation; overrides are telemetry-only

- **Evidence:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
  (1262–1286) omits `priority`, so `createWorkOrder` uses
  `priority: input.priority ?? 0` (`work-orders.ts:645`). The only public setter
  is `src/farmbench/tools/registry/scheduler.ts#reorder_work_order` (548–616):
  schema `priority: { type: 'integer' }` (562), `numberArg` (573), validated only
  with `Number.isSafeInteger` (574–580) — no published band. It calls
  `src/farmbench/engine/scheduler/carry-over.ts#reorderWorkOrder` (482–491) and
  records only a counter via `recordPriorityOverride` (carry-over.ts:856–863).
- **Live caller chain:** `reorder_work_order tool → reorderWorkOrder →
  state.workOrders → runScheduler → sortWorkOrders (index.ts:738,1744)`;
  override count is written to `extendedSystems.resumeTelemetry.priorityOverrides`
  but is not projected in `WorkOrderObservation` (`observe.ts:1949–1982`).
- **Impact:** a caller can pin one order arbitrarily above all others; fairness
  then rests entirely on the 40-tick escape, and the agent cannot see that
  arbitration was skewed.
- **Fix:** clamp `reorderWorkOrder` to a published integer band (e.g. −10..10)
  and reject outside it, or derive effective priority from due day; add
  `priorityOverrides` to `resumeTelemetry` projection in `buildObservation`.

### F4 — Whole-farm plan is not an order source

- **Evidence:** `src/farmbench/engine/farm-plan.ts#recordFarmPlan` (94–157)
  writes only `extendedSystems.farmPlan.plans` and returns `{ plan, budget }`;
  no `workOrders` mutation. `FarmPlanInput` (51–59) carries
  `acreageByEnterprise` only — no operation, priority or enterprise tag on
  orders. `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`
  registers `record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status`
  — none mints an order. `lat.md/runner-scripts.md#Whole-farm planning and
  budgeting` (75–81) confirms a plan is an advisory record.
- **Live caller chain:** `record_farm_plan → recordFarmPlan → extendedSystems.farmPlan
  (no queue edge)`; actual orders come from
  `field-work tool → createOperationWorkOrder → createWorkOrder`.
- **Impact:** an agent that "plans" several enterprises has scheduled nothing;
  the stage-2 premise in the prompt is unmet. Unchanged from prior audit F2.
- **Fix:** correct the doc to say plans are advisory and never populate the
  queue, or add an explicit `plan_to_work_orders` tool that emits `proposed`
  orders per `acreageByEnterprise` key with a published priority rule and
  `enterpriseId` equal to the acreage key — still requiring agent activation.

### F5 — Starvation escape waits 40 ticks (~10 days) with no priority-adjusted aging

- **Evidence:** `src/farmbench/engine/scheduler/work-orders.ts#STARVATION_WAIT_TICKS
  = 40` (1722), consumed by `#selectNextQueuedOrder` (1737–1743) via
  `#queueWaitTicks` (1691–1699), measured from `createdTick`. `lat.md/simulation.md#Phase
  clock` fixes four phases/day, so 40 ticks = 10 crop-year days.
- **Live caller chain:** `runScheduler (index.ts:1241) → selectNextQueuedOrder
  (work-orders.ts:1737–1743) → longestWaitingQueued (1702–1720)`; the active
  loop (`index.ts:dispatchOrder, 807–822`) has no age override.
- **Impact:** a late/low-priority enterprise can be idle for ~10 days while a
  high-priority class is continuously fed; there is no published SLA and no
  due-day-sensitive threshold. Unchanged from prior audit F3.
- **Fix:** use priority-adjusted wait (e.g.
  `waitTicks >= STARVATION_WAIT_TICKS / (1 + max(0, priority))`), add a
  `queuedAtTick` stamp for honest time-in-queue, and apply least-recently-run
  to the active loop. Document the bound in `lat.md/scheduler.md#Scheduling loop`.

---

## Low

### F6 — No committed per-enterprise fairness evidence artifact

- **Evidence:** `docs/reference/scripted-year-baseline.json` (schemaVersion 2,
  seeds 1/2/3) records NAV/hashes/`harvestedCropLots` and
  `mechanicScenarios[].toolCodes`; a grep for
  `fairness|waitTicks|enterprise|priority|starvation` returns no matches.
  `lat.md/runner-scripts.md#Scripted farm driver` pins the artifact as the
  fixed-seed 365-day reference. Partially mitigated by the new observation
  fairness read (`observe.ts:1978–1982`) and UI fairness notes
  (`lat.md/web-client.md:1232`).
- **Impact:** no committed proof that every enterprise's orders make progress;
  "prioritized without starvation" cannot be verified from reference evidence.
- **Fix:** add a bounded `dispatchFairness` side-band block (per-enterprise
  dispatched/completed counts, max/p95 wait, starvation-escape count) to
  `ScriptedRunResult` and the reference report; do not change RNG streams or
  state hashes.

---

## Resolved since prior audit

Re-checked against current source; these prior findings/seams no longer hold:

1. **Prior F4 — "Enterprise identity missing from the observation."** Resolved.
   `src/farmbench/engine/observe.ts#WorkOrderObservation` now includes
   `'enterpriseId'` (line 1963) and a `fairness` read (1978–1982);
   `src/farmbench/engine/observe-views.ts#buildDetailedObservation` projects
   `enterpriseId` (4858–4860) and `fairness` (4834–4842). `lat.md/web-client.md:1232`
   documents fairness notes in the UI.
2. **Prompt's suspected strict-priority comparator that ignores enterprise
   identity.** Not present. `work-orders.ts#sortWorkOrders` (1575–1600) does
   enterprise round-robin inside each priority bucket and breaks ties by due
   day, createdTick and id (1541–1557).
3. **Prompt's suspected advisory-only preemption.** Not present.
   `work-orders.ts#preemptForHigherPriority` (1646–1688) is called by
   `index.ts#preemptQueuedOrder` (1676), itself called from the live queued
   loop in `runScheduler` (1309).
4. **Prompt's suspected missing selection aging / enterprise awareness.**
   Not present. `work-orders.ts#selectNextQueuedOrder` (1731–1753) uses
   `STARVATION_WAIT_TICKS` (40), `longestWaitingQueued`, and filters on
   `(enterpriseId ?? fieldId)`; its live caller is `index.ts:1241`.
   (F2 above is a *residual quality* gap in how the round-robin is consumed,
   not the suspected starvation seam.)
5. Prior audit line numbers for the comparator (work-orders.ts:1539–1540) are
   stale; the current `compareWorkOrderUrgency` is at 1541–1557 and
   `sortWorkOrders` at 1559–1603.

---

## Verified working (not findings)

- `createSchedulerSystem` is the live `scheduler` TickSystem
  (`index.ts:2282–2711`) and calls `runScheduler` at 2528–2536; tick order is
  fixed by `lat.md/simulation.md#Tick ordering`.
- Chosen orders are really settled: `advanceWorkOrder`, seed inventory/expense
  once-only at dispatch (1440–1504), `postWorkOrderCosts` (2127–2204),
  `recordCompletedWorkOrder` (2540), `applyCropWorkOrderCompletion` (2689),
  fail-closed `failCropSettlement` (143–176).
- Overdue priority bumps are capped by `carry-over.ts#OVERDUE_BUMP_CAP`
  (`index.ts:2418–2425`); paused orders auto-cancel at 21 days
  (`AUTO_CANCEL_PAUSED_DAYS`, `index.ts:2354–2369`).
- Capacity is single-sourced: `capacityResourcesForState`, `availableSlotsFor`
  and `crewSlotsAfterReserves` bound dispatch (`index.ts:676–716, 1264–1271`);
  no phantom slot is created for orders.
- `get_observation` and `get_work_orders` expose queue priority, enterprise,
  age and fairness before dispatch (`registry/observe.ts:320–359,450–469`).
- `lat.md/state-model.md#Active domains` domains derive from state presence
  (`src/farmbench/engine/active-domains.ts#activeDomains`, 11–35); this is the
  multi-enterprise context the queue arbitrates over, though work-order
  `enterpriseId` is a separate free string (F1).
