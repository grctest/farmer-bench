# Stage 5 — Work-order interaction (who gets the shared day?)

Over a 365-day season crop work (plant/spray/harvest/forage cut) and partner work queue at once. This stage checks whether the scheduler arbitrates them fairly and whether carry-over/overdue behave as documented.

## Intended behavior

`lat.md/scheduler.md#Work orders, #Scheduling loop` says orders advance through a capacity-bounded scheduler with certification, daylight and preemption; `#Carry-over and resume` documents bounded auto-cancel, a nightly overdue priority bump, and an `autoResumeDecision` re-validation state machine. `lat.md/simulation.md#Tick ordering` fixes the canonical system order and says every tick checks invariants. `lat.md/scheduler.md#Standing night automations` describes night proposals.

## What works now

- **`runScheduler` is a real implementation.** It gates on `trafficable`, infrastructure and machine health, applies daylight/slip-adjusted hours, advances acres-exact progress with zone commits, checks operator certification, honours truck slots, supports preemption and emits `WORK_ORDER_REASSIGNED` notices (`src/farmbench/engine/scheduler/index.ts:240-624`). Lifecycle transitions use an explicit `ALLOWED` matrix (`src/farmbench/engine/scheduler/work-orders.ts`).
- **Weather-resume and stale-machine release are invoked** (`src/farmbench/engine/scheduler/index.ts:682-790,896-897`), and resume telemetry is recorded (`:1016-1028`). F4 added recovery alerts naming `repair_machine` then `activate_work_order` for machine-breakdown pauses and `activate_work_order` for weather pauses (`lat.md/tools.md#Observations`; `src/farmbench/engine/observe.ts`).
- **Overdue auto-cancel is real.** Nightly an overdue order gets `+1` priority up to `OVERDUE_BUMP_CAP` and cancels at `OVERDUE_AUTO_CANCEL_DAYS` with an `OVERDUE_ORDER` notice (`src/farmbench/engine/scheduler/index.ts:980-1011`; constants in `src/farmbench/engine/scheduler/carry-over.ts:20`).
- **Both domains share one queue for field work.** `plant_field`, `harvest_field`, `manage_forage schedule` all create orders in `state.workOrders`; livestock chores do not create competing orders (see asymmetry below).
- **`CANONICAL_SYSTEM_ORDER` is enforced** (`src/farmbench/engine/tick.ts:18-34`) with `assertSameSystemSet` rejecting divergent sets; adding an enterprise does not change the set.

## What is broken or missing now

1. **One domain can still starve the other — relief is cancellation (IE-4b STILL-OPEN).** No `enterpriseId` on work orders (`src/farmbench/engine/scheduler/work-orders.ts:230-288`); comparator is priority → dueDay → createdTick → id (`:1043-1061`), with longest-wait rotation only inside the top class (`:1161-1177`). No fair-share rule exists.
2. **The partner enterprise's work is not in the queue (IE-4b).** `husbandry_task`, `perform_species_chore`, `manage_herd_work`, `manage_livestock` call engine mutators directly, so `lat.md/scheduler.md:3` ("single mutation path for field and livestock operations") is only half true; there is nothing to arbitrate for livestock work.
3. **The documented resume state machine is dead code (IE-11 STILL-OPEN).** `autoResumeDecision`/`autoResumePlan` (`src/farmbench/engine/scheduler/carry-over.ts:330-395`) have no engine or tool callers (only re-exported in `src/farmbench/public/engine.ts:309-310`); `resumeWeatherPausedOrders` never calls `resumeConditionsMet` or books sunk cost. The stale-pause cancel uses literal `21` at `src/farmbench/engine/scheduler/index.ts:964` instead of `AUTO_CANCEL_PAUSED_DAYS`. `setResumeConditions` has no tool caller. The brief confirms `autoResumeDecision` is never called by the night scheduler.
4. **`predictedClearTick(order, [])` is a permanent no-op (IE-11).** `get_action_capacity` passes an empty forecast (`src/farmbench/tools/registry/scheduler.ts`), so the agent's "first clear tick" readout never resolves.
5. **Trafficability is consumed before it is produced (IE-10 STILL-OPEN).** `field.trafficable` is written by agronomy at `src/farmbench/engine/agronomy.ts:651-661,718`; the scheduler (index 3) reads it at `src/farmbench/engine/scheduler/index.ts:340,472,776,818` before agronomy (index 4) runs (`src/farmbench/engine/tick.ts:18-34`). A flood can dispatch work onto an untrafficable field for one tick.
6. **Cross-domain work lags a tick (IE-10).** scheduler(3) → agronomy(4) → livestock(5) → apiary(6): pollination is read by agronomy from `state.apiary` before the apiary system updates it; same-tick `forage → herd → manure → soil` closure does not occur.
7. **Invariants are night-only by default (IE-11).** `endPhase` sets `validate = options.validate ?? (run.validateAlways === true || phase === 'night')` (`src/farmbench/engine/facade.ts:263-265`); a dual-domain corruption can persist until Night close.
8. **Night automation state is clobbered every night (IE-2).** See stage 3; `src/farmbench/engine/scheduler/index.ts:957,959,1015`.

## Verification

Source verification of `scheduler/index.ts:928-1015` (night rebuild), `work-orders.ts:1043-1177` (comparators), `carry-over.ts:20,90,330-395` (dead/used helpers), `tick.ts:18-34`, `agronomy.ts:651-718`, `facade.ts:263-265`. Seed-1 probe `get_action_capacity` showed 10 machine slots with zero queued/paused orders. No live model provider used.

## Exact fixes

- Add `enterpriseId` to work-order creation/state plus a domain-fair comparator; route livestock chores through work orders or charge them against the same `CapacityResources`.
- Call `autoResumeDecision`/`autoResumePlan` from `resumeWeatherPausedOrders` so `resumeConditionsMet` and sunk-cost handling run; use `AUTO_CANCEL_PAUSED_DAYS` instead of literal `21`; wire `setResumeConditions` to a tool or remove it.
- Pass a real forecast into `predictedClearTick`, or drop the field.
- Move the `trafficable` write into the climate system (or re-derive `isTrafficable(field.soil)` inside the scheduler); gate any same-tick reordering of livestock/apiary behind a ruleset because golden hashes change. Enable per-tick validation for two-domain runs.
- Fix the night clobber as described in stage 3.
