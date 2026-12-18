# Stage 3 - Work execution

Persona: solo owner-operator, no employees. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Partially functional** (the one-owner dispatch path runs, but owner hour authorities disagree, a paused order can hold the only slot, and the pumpkin hand-harvest charge is not settled).

## Scope

`start_work_order`/`activate_work_order` with only the owner as operator, `get_action_capacity`, qualification gates, `verify_field`, `manage_*` chores, `end_phase`, `advance_one_day`, `reflect`, and `end_day` (reflection close). Prove one-person capacity is neither silently supplemented nor deadlocked, and that round budgets do not truncate required work.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `start_work_order` | `src/farmbench/tools/registry/scheduler.ts:342`, order 10, phase `M/A/E` | `createOperationWorkOrder` (or fertilizer variant) | appends proposed order | none until activation | work-order invariants | activation hint via `withActivationView` | none | `src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore` | source-verified |
| Exposed | `activate_work_order` | `scheduler.ts:388`, order 12, phase `M/A/E` | `activateOperationWorkOrder` | binds machine+operator, reserves/activates or queues | `runScheduler` owns progress | `reserved`/`active`/`queued` transitions | `workOrderId`, `workOrderStatus`, `enablingTool` | none | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Exposed | `get_action_capacity` | `scheduler.ts:194`, order 9, phase `*` | capacity readout | none | derives the scheduler budget | reads fleet/wellbeing | `schedulableCrew`, `pausedOrders[].predictedClearTick` | none | `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` | source-verified |
| Exposed | `verify_field` | `scheduler.ts:620`, order 16, phase `M/A/E` | `verificationOutcomeFor` + `priceMissingRecord` | consumes machine condition, may post re-filing cost and hours | none | verification outcomes | findings in result | `labor`/`cash` re-filing entry | `src/farmbench/tools/registry/scheduler-verification.ts#priceMissingRecord` | source-verified |
| Exposed | `manage_*` chores | e.g. `manage_livestock`, `manage_bees`, `manage_dairy` in their registries | action tables | direct herd/apiary mutation | per-herd phase cap and overtime price | herd/apiary state | action result | costs via ledger | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified |
| Exposed | `end_phase` | `clock.ts:15-108`, order 78, phase `*` | preview only | dispatcher advances the clock | `advanceInteractivePhase` | clock/phase invariants | sleep preview | none | `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase` | source-verified |
| Exposed | `advance_one_day` | `labor.ts:867`, order 47.15, phase `M/A/E` | preview only | dispatcher full-day cascade | `advanceSessionPhase` loop | resets rounds/locks/idempotency | `skippedDay` in result | none | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |
| Exposed | `reflect` | `clock.ts:126-135`, order 80, phase `R` | OK marker | none | reflection window | reflection counters | none | none | `src/farmbench/runner/reflection.ts` | source-verified |
| Exposed | `end_day` | `clock.ts:110-124`, order 79, phase `*` | preview only | closes reflection only | dispatcher | clears reflection flags | refusal `NOT_IN_REFLECTION` names `advance_one_day` | none | `src/farmbench/runner/dispatcher.ts:1427-1451` | source-verified |
| Reachable | owner binding | crew 1 from `capacityResourcesForState`; `bindRunnableCropWorkOrder` prepends `W-owner` | - | - | - | - | - | - | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | source-verified |
| Executed | one slot, no phantom crew | `phaseCapacity` crew hours = `windowHours * fatigue` for crew 1; `availableSlotsFor` = min(machines-used, slots-used) | - | - | `runScheduler` | one active owner order at a time | `schedulableCrew` | - | `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` | source-verified |
| Effective | fatigue slows work | `slipForOperator` -> `workOrderSlipRate` shaves productive hours | - | - | `runScheduler` line 1108 | fatigue/sleep/stress | `slipRisk` readout | - | `src/farmbench/engine/wellbeing-system.ts#workOrderSlipRate` | source-verified |
| Effective | owner hours cap | 12 h gate only in `activate_work_order`; 18 h only at Night | - | - | - | `workedHoursToday` | - | - | `src/farmbench/tools/registry-work-order-activation.ts:302-315`; `src/farmbench/engine/scheduler/index.ts:1983-1994` | source-verified |
| Repeatable | round budget | 10 rounds per interactive phase + 10 reflection; batch = one round; at the limit the phase auto-closes | - | - | `closePhaseAtRoundLimit` | `roundsByPhase` | `ROUND_BUDGET_EXHAUSTED` only when already at cap | none | `src/farmbench/engine/clock.ts#MAX_ROUNDS_PER_DAY`; `src/farmbench/runner/dispatcher.ts:776-836` | source-verified |

## Full trace

1. **Propose.** `start_work_order` resolves the operation, field, acres and effect data and appends a `proposed` order through `createOperationWorkOrder`. With no `machine_id`/`operator` supplied it does not silently activate: `withActivationView` stamps `workOrderId`, `workOrderStatus` and `enablingTool: activate_work_order` (`src/farmbench/tools/work-order-planning.ts#withActivationView`).
2. **Bind.** A solo agent calls `activate_work_order` with its machine and `W-owner` (or uses `plant_field`-style tools whose `requireRunnable` path calls `bindRunnableCropWorkOrder`, which prepends `W-owner` and a free machine). `activateOperationWorkOrder` re-derives capacity from state, runs `machineCapabilityVerdict`, resolves the implement/header, and checks:
   - machine serviceability and delivery,
   - `OPERATOR_BUSY` / `MACHINE_BUSY` for a second binding on the same unit (`registry-work-order-activation.ts:1017-1038`),
   - owner fatigue ≥ 90 / wellbeing score < 30 -> `OPERATOR_EXHAUSTED` (lines 285-301),
   - owner projected hours > 12 -> `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` (lines 302-315),
   - crew saturation -> `queueWorkOrder('phase_capacity')` with a recoverable `OK`/`QUEUED` and `enablingTool: end_phase`.
3. **Dispatch.** `runScheduler` derives resources once, holds the overhead reserve, computes `crewAfterReserve`, and deals one slot to one active order. `claimedOperatorIds`/`claimedMachineIds` prevent two active orders from sharing the owner or machine; a second order is queued with `phase_capacity`. The order's field hours are the phase's daylight hours apportioned across the live slots, multiplied by machine condition and `(1 - slip)`.
4. **Owner as sole crew.** For crew 1 the `phaseCapacity` owner term is exactly `windowHours * fatigueMultiplier`; `base.crew` is a fallback and never adds a phantom slot (`DEFAULT_CAPACITY_RESOURCES` is overridden by `capacityResourcesForState`). No path silently supplements the owner with a hired hand: `availableOperatorIds` returns only `W-owner` plus *employed* workers, and the persona has none. `machines` can exceed 1, but `availableSlotsFor` is bounded by the crew count, so extra machines sit idle rather than creating parallel work.
5. **Deadlock check.** A paused operator order holds the owner (`orderHoldsOperator`), consumes the only crew slot in dispatch and blocks a second activation with `OPERATOR_BUSY`; the owner also accrues 2 h/phase for it. The Night carry pass releases the operator (`nightlyOperatorRelease`) and the order can then be resumed or cancelled, so this is a day-scoped stall, not a permanent deadlock - but it is a real solo trap (F-06).
6. **Verification.** `verify_field` requires a prior `complete` order on the field, derives the check kind from the operation when omitted, reads persisted settings (caller readings are ignored for feed audits and bin probes), consumes machine condition, and prices canonical `missing_record:` findings through `priceMissingRecord` (max 5,000c and 4 rework hours). It is usable without a crew.
7. **Chores.** Routine livestock/apiary care dispatches through action tables and mutates directly; per-herd/per-phase counters cap free chores and price overtime. Intensive herd-work also consumes crew hours. None of this requires a hired hand.
8. **Clock.** `end_phase` is a preview in the registry; the dispatcher performs the transition, enters reflection when eligible, supports multi-day sleep (`wake_in_days` 2-30, clamped to the horizon), and auto-closes a phase at the round limit. `advance_one_day` runs the full morning->morning cascade and refuses past the horizon. `reflect` only exists in the reflection window, and `end_day` only closes that window (a refusal names `advance_one_day`).
9. **Round budget.** A provider turn is one round regardless of how many calls it batches (`invokeBatch` charges once). Ten rounds per interactive phase plus ten reflection rounds per day is therefore a turn budget, not a call budget. A solo farmer can batch daily chores, orders and sales into few turns; when the cap is reached the phase closes automatically with a diagnostic, so work is never truncated mid-call - only the chance to issue more turns in that phase.
10. **Hand-harvest defect (F-04).** For pumpkin, `harvest_field` looks up `HAND_HARVEST_LABOUR` and, without a booked custom crew, returns `QUEUED` with `reason: HAND_HARVEST_CREW_REQUIRED` and `crewEnablingTool: manage_harvest` (`src/farmbench/tools/registry-work-order-harvest.ts:577-601`). The order still exists as a proposal, and `activate_work_order` has no crew-size gate, so a solo owner can activate it manually. At completion only `applyFlowerHarvestCompletion` consumes `costCentsPerAcre` (`src/farmbench/engine/crop-completion.ts:1645-1658`); the pumpkin hand-harvest cost (12,000c/ac) and 8 h/ac are never posted or charged. The advertised "bind cash and hours" promise is unimplemented for pumpkin.

## Defects and notes

- **F-04 (High):** pumpkin hand-harvest cost/hours unenforced; soft booking hint bypassable.
- **F-05 (Medium):** three owner-hour authorities (12 h activation, 18 h Night dispatch, phase-window crew hours vs 2 h/order/tick wellbeing) and `resume_work_order` skips the 12 h gate.
- **F-06 (Medium):** paused operator order monopolizes the only owner slot and accrues hours without progress; `OPERATOR_BUSY` has no enabling tool.
- **F-07 (Medium):** direct-charge chores do not consume owner hours.
- **Positive:** `MACHINE_BUSY`, `OPERATOR_BUSY`, `OWNER_HOURS_EXCEEDED`, `OPERATOR_EXHAUSTED`, `ROUND_BUDGET_EXHAUSTED`, `PHASE_NOT_ALLOWED` and `LIMIT_REACHED` are specific, typed and non-destructive; no handler rejection mutates state.

## Residual risk

- No field operation was executed; progress rates, slip shaving and completion settlement are source-verified only.
- The 40-acre opening field has two zones, so zoned coverage paths apply; only the shared zone/whole-field dispatch code was read, not every zoned operation variant.
