# Stage 1 — Orientation

## Question

Does the agent see operator skill, authority, fatigue and daylight windows before binding orders?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 23) promises a compact `readiness` view with each hand's role, skill, fatigue and certifications. `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` (line 59) publishes `WORKER_SPECIALTIES` with skill floors and `setSpendLimit` for bounded authority. `lat.md/core-primitives.md#Calendar` (line 29) supplies `daylightHoursForRunDay`. `lat.md/scheduler.md#Scheduling loop` (line 35) says the scheduler enforces qualification and fatigue rules.

## What works

- `buildObservation` publishes a `readiness.crew` array: probe `out-01` shows `W-1` with `skill: 0.3`, `fatigue: 0`, `certifications: []`, `spendLimitCents: null`, and a `qualifiedOperations` list. Source: `src/farmbench/engine/observe.ts#buildObservation:1517-1537`, placed at `readiness.crew` at line 2043.
- `date.daylightHours` is published (`11.0` on run day 1, probe `out-01`): `src/farmbench/engine/observe.ts#resolveDate:2109-2127`.
- All nine gate tools are provider-visible (427/427 registered tools visible, probe `out-01`): `hire_worker`, `manage_workforce`, `delegate_work_order`, `activate_work_order`, `start_work_order`, `get_work_orders`, `get_observation`, `end_phase`, `assign_task`.
- `qualifiedOperations` is computed from the live `operatorQualifiedForOperation` helper (`observe.ts:1532-1534`), so the agent can see which operations a hand is *declared* qualified for.

## What is broken or missing for an AI agent

- **`qualifiedOperations` is misleading for a low-skill hand.** Probe `out-01`: the skill-0.3, no-certificate `W-1` is reported as qualified for 20 operations including `till`, `plant` and `harvest`, even though `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6`. The published floor is not reflected in the qualification signal the agent reads.
- **Authority is shown as a raw field, not a gate result.** `spendLimitCents: null` is present in `readiness.crew`, but no field says whether a given order is within that limit; the agent must discover `APPROVAL_REQUIRED` only by calling `delegate_work_order` (probe `out-02` shows that call succeeding for `W-1` with no spend seam).
- **The work-order status view does not carry the bound operator's legality.** `WorkOrderObservation` (`observe.ts:384-404`) has `operatorId` but no `operatorQualified`, `operatorFatigue` or `daylightHours`; `get_work_orders` (`tools/registry/observe.ts:368-388`) returns the raw order. The agent cannot verify a binding from the order view alone.
- **`qualifiedOperations` is computed without the specific order.** `observe.ts:1533` calls `operatorQualifiedForOperation(state, worker.id, operation)` with no `order` argument, so destination-dependent haul qualification (CDL radius) is evaluated at the elevator default, not the order's real destination.

## Fix

1. Extend `WorkOrderObservation` with `operatorQualified`, `operatorFatigue`, `operatorExhausted` and `daylightHours`, computed per order by passing the order into `operatorQualifiedForOperation`.
2. Add a `withinSpendAuthority` boolean to `CrewReadinessObservation` so the agent sees authority before calling `delegate_work_order`.
3. Make `qualifiedOperations` respect the same skill/specialty floors used at binding once F1 is fixed, so the observation cannot advertise a qualification the gate will not honour.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1517-1537,2043`, `#WorkOrderObservation:384-404`, `#resolveDate:2109-2127`; `src/farmbench/tools/registry/observe.ts#get_work_orders:368-388`; `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES:27-32`; `--seed 1` probe fields `observationKeys`, `dateView`, `hiredCrewView`, `toolExposure`, `directQualificationOfLowSkillNoCertWorker` (`probes/out-01-orientation.json`).
