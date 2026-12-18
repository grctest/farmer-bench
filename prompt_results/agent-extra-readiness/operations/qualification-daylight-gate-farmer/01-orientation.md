# Stage 1 — Orientation

**Question:** does the agent see operator skill, authority, fatigue and daylight windows
before binding orders?

**Contract (`lat.md`):**
- `lat.md/scheduler.md#Scheduling loop` — the scheduler "assigns qualified operators, honors
  daylight"; `operatorQualifiedForOperation` "applies certification gates"; `createSchedulerSystem`
  "enforces qualification, truck-slot, and fatigue rules".
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` — specialties,
  certifications, spend authority and standing rosters are published through `manage_workforce`.
- `lat.md/environmental-systems.md#Worker safety` — certifications, PPE and hazard readouts are
  published via `get_safety_status`.

## What works (source-verified)

- `tools/registry/observe.ts#get_observation` (:316) → `engine/observe.ts#buildObservation`
  (:4013) → `engine/observe-views.ts#buildObservationContext` (:4494) → `workOrderGateView`
  (:2084). This view publishes, per non-terminal work order: `operatorQualified` computed live by
  `operatorQualifiedForOperation` (:2106-2111), `operatorFatigue` (:2112), and `daylightLegal =
  phaseCapacity(state.clock, capacityResourcesForState(state)).fieldHours > 0` (:2114-2116).
  Queued orders additionally publish `fairness` (`waitTicks`, `starvationWaitTicks`,
  `longestWaiting`) at :4834-4840.
- `engine/observe.ts#CrewReadinessObservation` (:1767-1810) exposes each hired hand's `skill`,
  `fatigue`, `certifications`, `spendLimitCents`, `qualifiedOperations`, `specialty`,
  `stockChoresQualified`, `dutyCount` and `dutyStatus`; built by `buildObservation` and exposed
  as `crew` on the observation (observe.ts:4110, :4626).
- `engine/observe-alerts.ts#resolveDate` (:330-342) sets `daylightHours` from
  `daylightHoursForRunDay`, and `buildObservationContext` attaches it as `date` (:4336). So the
  seasonal daylight-hours window **is** visible to the agent through `get_observation`.
- `engine/observe.ts#DateObservation` also carries `phase`, and the work-order view carries the
  bound `operatorId`/`machineId` (:4852-4854), so a legal binding is verifiable from observation.

## What is broken or missing for an AI agent

- **F5 (Low).** `tools/registry/scheduler.ts#get_action_capacity` (:194, data block :268-334)
  publishes `windowHours`, `crewHours`, `availableCrewHours`, `ownerStatus` and queue counts but
  **not** `daylightHours`, `fieldHours`, `nightLights` or a `bindingAllowed` flag — even though
  `engine/scheduler/capacity.ts#phaseCapacity` (:457-504) computes all of them and
  `createSchedulerSystem` (:2306, :2530) dispatches against exactly that `fieldHours`. At Night
  without lights, `crewHours` stays positive while `fieldHours` is 0, so the natural planning tool
  gives a positive-hours reading when nothing can bind.
- **F3 (Low).** `operatorQualified` and refusal payloads are bare booleans; the agent cannot tell
  whether a worker failed on skill, specialty, certification, fatigue, spend authority or duty
  commitment.

## Fix

- Add `daylightHours: capacity.daylightHours`, `fieldHours: capacity.fieldHours`,
  `nightLights: resources.nightLights === true` and `bindingAllowed: capacity.fieldHours > 0`
  to `get_action_capacity`'s returned `data` (scheduler.ts:268-334).
- Return a structured `{ ok, reason }` from `operatorQualifiedForOperation` and surface a
  `disqualifiers: string[]` in `CrewReadinessObservation`/`WorkOrderObservation`.

**Evidence:** source-verified; no runtime probe (per operator constraint).
