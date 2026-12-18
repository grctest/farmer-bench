# Stage 3 — Fatigue gate

**Question:** does an over-fatigued operator fail the binding gate rather than bind anyway?

**Contract (`lat.md`):**
- `lat.md/machinery-labor.md#Labor` — `fatigueGainForHours = 5*(hours-8)` capped at 100;
  `NIGHT_FATIGUE_RECOVERY_POINTS = 12`; the 90-point fatigue cutoff in `workerAvailable`.
- `lat.md/scheduler.md#Scheduling loop` — "an ill, injured, exhausted or unqualified hand is
  refused with `OPERATOR_EXHAUSTED`" and "the scheduler re-checks the bound hand every tick,
  pausing an active order when that hand becomes exhausted, injured or ill".
- `lat.md/environmental-systems.md#Worker safety` — hazard rate rises with fatigue
  `(1 + fatigue/100)`; heat and ergonomic exposure add separate hazards.

## What works (source-verified)

- **Hired hands:** `engine/labor.ts#workerAvailable` (:499-510) requires `fatigue < 90`, no
  injury/illness, `timeOffDays <= 0`, and `hours <= shiftHours * 1.5`. It is called by
  `operatorQualifiedForOperation` (:309) and by `availableOperatorIds` (scheduler/index.ts:2004),
  so an over-fatigued hand is neither selected at dispatch nor bound at booking
  (`activateOperationWorkOrder` refuses at :323-333 with `OPERATOR_EXHAUSTED`).
- **Active orders:** the active-order loop (scheduler/index.ts:852-868) pauses a bound hand at
  `fatigue >= 90` or injury/illness (`pauseWorkOrder(..., 'operator_exhausted', ...)` at :869-884),
  then re-checks the full `operatorQualifiedForOperation` (:938-962). With no progress, the order
  cannot settle a full pass of work.
- **Owner active orders:** paused at `fatigue >= 90` (:853-855). The night carry-over path also
  releases owner pauses via `ownerUnavailable = fatigue >= 90` (:2347-2348, :2372,
  :2479-2481).
- `fatigueCapacityMultiplier` (capacity.ts:106, :401) floors at 0.5 and `capacitySlipRisk`
  (:128, :402) prices the same wellbeing state, so fatigue also reduces scheduled hours.

**Live-caller chain:** `createSchedulerSystem` (scheduler/index.ts:2282) → `runScheduler` (:2528)
→ active loop (:824-962) and queue loop (:1209-1402); activation via
`tools/registry/scheduler.ts#activate_work_order` (:442) → `activateOperationWorkOrder`
(registry-work-order-activation.ts:285-416).

## What is broken or missing (F1 — Medium)

`registry-work-order-activation.ts#activateOperationWorkOrder` refuses an owner when
`wellbeing.fatigue >= 90 || ownerWellbeingScore(...) < 30` (:286-300), but the two dispatch-side
owner checks use only `fatigue >= 90`:

- `scheduler/index.ts#operatorQualifiedForOperation` owner branch (:282-283);
- `scheduler/index.ts#runScheduler` active-order exhaustion (:853-855).

`ownerWellbeingScore` (`engine/wellbeing-system.ts#wellbeingScore`, :112-118) is
`100 - 0.4*fatigue - 0.4*stress - 0.2*sleepDebt`. A stressed, sleep-deprived owner with
fatigue 80, stress 80, sleepDebt 40 scores 28 and is refused by a fresh booking yet is still
selected and allowed to continue an active order at dispatch. The gate is therefore **not
uniformly enforced** across the two paths under this lens.

## Fix

Introduce one shared `ownerExhausted(state)` helper (fatigue >= 90 || `ownerWellbeingScore < 30`)
and call it from `operatorQualifiedForOperation` (:283), the active-order loop (:853-855) and
`activateOperationWorkOrder` (:294). Update the night carry-over `ownerUnavailable` (:2348) and
`resumeContextFor`'s owner handling to use the same helper.

**Evidence:** source-verified; no runtime probe (per operator constraint).
