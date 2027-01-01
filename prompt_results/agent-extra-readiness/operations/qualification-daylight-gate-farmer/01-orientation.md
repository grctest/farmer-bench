# Orientation

## Scope

Does the agent see operator skill, authority, fatigue and daylight windows before binding orders?

## Contract

- `lat.md/scheduler.md#Scheduling loop` says the scheduler assigns qualified operators and honors daylight.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` defines specialties, earned certifications, bounded spend authority and standing rosters.
- `lat.md/environmental-systems.md#Worker safety` defines the hazard/certification gate and fatigue multiplier.
- `get_observation` (`src/farmbench/tools/registry/observe.ts:328`) returns the capacity block from `phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:470`) with `daylightHours` and `fieldHours` for the current phase and all four phases (`src/farmbench/engine/observe-views.ts:7938-7951`).
- The same observation returns `owner` wellbeing (fatigue, score, band, hours) and `readiness.crew` per employed hand (skill, fatigue, specialty, `qualifiedOperations`, `spendLimitCents`) from `src/farmbench/engine/observe-views.ts:7045-7232`.
- Bound orders in `get_observation.workOrders` carry `operatorQualified`, `operatorFatigue` and `daylightLegal` from `workOrderGateView` (`src/farmbench/engine/observe-views.ts:3034-3070`).

## Runtime evidence (seed 1)

Probe: `probes/probe-orientation.seed1.ts` / `probes/probe-orientation.seed1.out`.

- `get_observation` returned `capacity.daylightHours = 10.9948`, `capacity.fieldHours = 5.4974` in morning and a `phases` table for morning/afternoon/evening/night.
- Company-visible worker (`W-1`, hired `machine_operator`, certified `equipment_training`) returned `fatigue: 0`, `skill: 1.22`, `specialty: "machine_operator"`, `qualifiedOperations` (24 operations) and `spendLimitCents: null`.
- The owner block returned `fatigue: 0`, `band: "good"`, `ownerHoursCap: 12`, `ownerHoursUsed: 0`.
- A bound order in `get_observation.workOrders` exposed `operatorQualified: true`, `operatorFatigue: 0`, `daylightLegal: true`.
- `get_action_capacity` did **not** expose `daylightHours`, `fieldHours` or a `phases` table (`hasDaylightHours: false`, `hasFieldHours: false`, `hasPhases: false`).
- `manage_workforce action=status` returned only `{workerId, specialty, minSkill, skill, certAttempts}` — no fatigue, spend limit or certifications.
- `get_work_orders` returned the raw work-order record (`status`, `operatorId`, `machineId`, ...) without `operatorQualified`, `operatorFatigue` or `daylightLegal`; only `get_observation.workOrders` carries the gate truth.

## What works

- `get_observation` gives the complete pre-binding picture: daylight/field hours per phase, owner fatigue and hours, crew skill/fatigue/specialty/qualified operations/authority, and per-order qualification/fatigue/daylight flags once bound.
- `daylightLegal` is computed from the same `phaseCapacity(...).fieldHours > 0` authority the scheduler uses (`src/farmbench/engine/observe-views.ts:3065`).

## What is broken or missing for an AI agent

- The scheduler-owned `get_action_capacity` readout omits `daylightHours`/`fieldHours`; an agent that plans from the capacity tool has to call `get_observation` to learn the daylight window. (Finding F3)
- `manage_workforce action=status` omits `fatigue`, `spendLimitCents` and `certifications`, so the roster status tool cannot answer "is this hand rested and authorized?" without farming `get_observation`. (Finding F3)
- `get_work_orders` omits the gate truth that `get_observation.workOrders` adds, so the dedicated work-order view cannot prove a binding was legal. (Finding F3)

## Verdict

**Works through `get_observation`; status tools are incomplete.** All four orientation inputs are observable before binding, but the dedicated capacity, workforce-status and work-order tools do not publish the same doors.


---

**Implementation status (post-fix):** the gaps recorded in this stage are fixed and verified; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md#implementation-verification-post-fix).
