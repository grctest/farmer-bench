# Stage 6 — System wiring

**Question:** does `createSchedulerSystem` wire these gates into the live scheduling pass?

**Contract (`lat.md`):**
- `lat.md/scheduler.md#Scheduling loop` — `createSchedulerSystem` is "the TickSystem entry point:
  it wraps `runScheduler`, posts fuel and wear ledger costs, gates crop completion, and enforces
  qualification, truck-slot, and fatigue rules"; at Night it first runs `runNightAutomations`,
  then cancels paused orders past the cap and releases idle operators/stale machines, and only
  then dispatches queued work.
- `lat.md/simulation.md#Tick ordering` (per index) — the scheduler is a canonical tick system.

## What works (source-verified)

`engine/scheduler/index.ts#createSchedulerSystem` (:2282-2711):

- Truly a live `TickSystem`: `name: 'scheduler'` and a `run(state, context)` (:2285-2287), wired
  by `engine/systems.ts#createStandardSystems` (:25, :161).
- Derives resources once from state with chore reserve (:2292-2305) and `capacity =
  phaseCapacity(completedClock, resources)` (:2306), so the reserve hold, dispatch and
  `get_action_capacity` (registry/scheduler.ts:201-214) agree.
- Night: `runNightAutomations` (:2307-2314), stale-pause cancel (:2341-2369), owner-pause
  carry-over and operator/machine release (:2372-2378), overdue bump/cancel (:2394-2438), and a
  resume plan via `autoResumePlan`/`autoResumeDecision` (:2466-2495) whose `operatorAvailable` is
  **correctly computed** at :2479-2481 (`resumableOperators.length > 0 && !(owner && ownerUnavailable)`).
- Calls `runScheduler(working, capacity.fieldHours, ...)` (:2528-2536) — the daylight budget is
  the same figure the tool reports. The dispatch inside `runScheduler` applies qualification
  (:941, :1283-1373), daylight (:1209, :838-841, :1102), fatigue (:852-868), truck/machine slots
  (:833-837, :1254-1262), then posts fuel/wear/settlement (:2538-2707).
- The gates are not advisory: an unqualified candidate is never bound (:1283-1302, :1378-1402)
  and an already-bound operator who becomes unqualified/exhausted pauses the order (:869-884,
  :938-962).

**Live-caller chain:** `systems.ts#createStandardSystems` (:161) → `createSchedulerSystem`
(:2282) → `runScheduler` (:2528) → `operatorQualifiedForOperation` (:941, :1283, :1296, :1318,
:1358, :1368, :1807, :1909, :1919, :2256), `selectNextQueuedOrder` (:1241), `phaseCapacity`
(capacity.ts:457). Second enforcement point: `tools/registry/scheduler.ts#activate_work_order`
(:388, :442) → `registry-work-order-activation.ts#activateOperationWorkOrder` (:461).

## What is broken or missing

- **F2 (Medium).** Two in-tick resume passes inside `runScheduler` feed the authoritative
  `autoResumeDecision` a literal `operatorAvailable: true` (:1841 and :1943) although a qualified
  `operatorId` was resolved just above (:1804-1808, :1902-1915). The `NO_OPERATOR` hold in
  `carry-over.ts#autoResumeDecision` (:735-741) is unreachable on these passes. Functional risk
  is mitigated by the outer guards at :1809-1820 and :1916-1922, but the decision record is untrue.
  The night plan path (:2479-2481) shows the correct pattern.
- **F4 (Low).** `activateOperationWorkOrder` keeps an inline qualification authority
  (registry-work-order-activation.ts:285-416) alongside its call to the shared helper (:461).

## Fix

- Replace both literals at scheduler/index.ts:1841 and :1943 with `operatorId !== undefined`;
  mirror the night plan's `operatorAvailable` expression at :2479-2481 for owner availability.
- Fold the activation-gate inline checks into the shared structured verdict from
  `operatorQualifiedForOperation`, keeping only booking-specific checks in the tool layer.

**Evidence:** source-verified; no runtime probe (per operator constraint).
