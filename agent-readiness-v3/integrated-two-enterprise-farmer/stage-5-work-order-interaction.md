# Stage 5 — Work-order interaction

**Intended behavior.** Competing crop work (`plant_field`/`harvest_field`) and livestock chores must share one capacity-bounded queue, with state-derived slots, enterprise-fair priority, carry-over of paused orders, overdue auto-cancel, and no domain starving the other. Design intent: `lat.md/scheduler.md#Work orders`, `#Capacity`, `#Scheduling loop`, `#Carry-over and resume`, and `lat.md/simulation.md#Tick ordering`.

**What works now.**

- **Capacity is real (IE-4a FIXED).** `get_action_capacity` reported `machines:10, schedulableMachines:10, crew:1` at seed 1; `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55`) is used by both `runScheduler` (`src/farmbench/engine/scheduler/index.ts:244`) and `createSession`. Buying/hiring raises slots, so both enterprises can plausibly be worked.
- **Work orders carry enterprise identity and are fairly ordered (IE-4b mostly FIXED).** `WorkOrderState` has `domain`/`enterpriseId` (`src/farmbench/engine/scheduler/work-orders.ts:244-245,382-383`) and `sortWorkOrders` interleaves enterprise queues round-robin within each priority band (`:1085-1129`). Probe: `plant_field` created `WO-001:plant:dom=crop:ent=F-001:queued` with `seedCostCents:6`. A queued order now surfaces an alert naming `get_action_capacity` (`src/farmbench/engine/observe.ts:887`).
- **Carry-over no longer destroys Night automation (IE-2 FIXED).** In `createSchedulerSystem.run`, automation runs first (`src/farmbench/engine/scheduler/index.ts:980-1004`) and the Night carry-over block now rebuilds from `working`: `const notices = [...working.notices]` (`:1009`), `working.workOrders.map(...)` (`:1015`), `working = { ...working, workOrders, notices }` (`:1084`), preserving `resumeTelemetry` from `working` (`:1101-1114`). `AUTOMATION_EXECUTED` notices and `runNightAutomations` effects survive.
- **Overdue and stale-pause policy uses named constants.** Auto-cancel uses `AUTO_CANCEL_PAUSED_DAYS` (`src/farmbench/engine/scheduler/index.ts:1023`) rather than the old literal `21`; overdue orders bump priority up to `OVERDUE_BUMP_CAP` and cancel past `OVERDUE_AUTO_CANCEL_DAYS` (`:1042-1081`). `lat.md/scheduler.md#Carry-over and resume` describes the policy.
- **Resume plumbing is better wired (IE-11 partial FIXED).** `autoResumePlan` is now called in the Night block (`src/farmbench/engine/scheduler/index.ts:1089-1095`); `setResumeConditions` has a tool caller (`src/farmbench/tools/registry/scheduler.ts:962`); `predictedClearTick` receives a real forecast via `resumeForecastForOrder` (`:196`); `assertDomainCapabilities` is composed into both `createRun` and `restoreRun` (`src/farmbench/engine/facade.ts:155,211`).
- **`manage_herd_work trim` completes a hoof-trim session** (`src/farmbench/tools/registry/herd-work.ts:78-80`), closing the v2 partner-work dead end.

**What is broken or missing now.**

- **IE-4b remainder:** livestock chores still mutate directly and consume no scheduler slot (see stage 3), so fairness cannot apply to them. A two-enterprise agent sees only crop work in `get_action_capacity`.
- **NEW IE-17:** `autoResumePlan` is called but its decisions are only *counted* (`plannedResumes`) and written to `resumeTelemetry` (`src/farmbench/engine/scheduler/index.ts:1089-1114`); the `workOrders` written back are the carry-over-mapped orders, not the plan's resumed orders. A recovered paused order still needs an explicit `activate_work_order`. This is better than v2 (no caller at all) but the state machine is not yet applied.
- **IE-10 (still open):** the scheduler reads `field.trafficable` (`src/farmbench/engine/scheduler/index.ts:385,524,828,870`) before agronomy writes it (`:679,746`) because `scheduler` is index 3 and `agronomy` index 4 in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-35`). Livestock (5) and apiary (6) also run after agronomy, so cross-domain closure lags one tick. No golden-safe fix has landed.
- **NEW IE-18:** full invariant validation remains night-only by default: `run.validateAlways === true || clock.phase === 'night'` gates `assertStateInvariants` in `src/farmbench/engine/facade.ts:268`, and `validateAlways` is opt-in via `FARMBENCH_VALIDATE=always` (`src/farmbench/settings.ts:159`). Two-domain states are only fully checked at night.

**Exact fixes.**

1. Apply `autoResumePlan` results to the persisted `workOrders` in the Night block (set status/machine/operator from each `decision.action === 'resume'`), not just to telemetry (NEW IE-17).
2. Route livestock chores through work orders or charge a `choreHours` debit against the same `CapacityResources` so both enterprises appear in the queue (IE-4b).
3. Re-derive `isTrafficable(field.soil)` inside the scheduler or move the trafficability write into the climate system; document the unavoidable one-tick lag for livestock/apiary rather than reordering (IE-10, golden hashes change if reordered).
4. Enable per-tick invariant validation for two-domain runs (set `validateAlways` from run config, not only env) (NEW IE-18).
