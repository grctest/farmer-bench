# Findings and fixes - capacity-rebind farmer

Severity-ranked, source-verified. No dispatcher probe was run, so no finding rests
on runtime output.

Counts: **0 high, 2 medium, 4 low**.

---

## F1 - MEDIUM - Contractor crew days never become dispatch slots

**Evidence**

- `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:362-425`)
  reads only workers, machines, structures and wellbeing; it never reads
  contractor bookings.
- Contractor work is booked into a separate pool
  (`src/farmbench/engine/contractor-capacity.ts#bookContractor`,
  `#contractorPoolCrewDays`) and then applied immediately as synthetic
  already-complete work orders with `machineId: 'CONTRACTOR'`,
  `operatorId: 'CONTRACTOR'` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:948-957`,
  `:1017-1023`, `:1064-1070`, `:1110-1115`).
- `availableOperatorIds` never returns `CONTRACTOR`
  (`src/farmbench/engine/scheduler/index.ts:1898-1936`), and
  `operatorQualifiedForOperation` rejects an unknown operator id
  (`scheduler/index.ts:287-314`), so contractor orders are not arbitrated by the
  queue.
- `lat.md/machinery-labor.md:87` says "See [[scheduler#Capacity]] for how the
  resulting crew days are consumed", but the Capacity section does not mention
  contractor crew days.

**Impact**

The lens "hiring crew or contractors rebinds dispatch slots" holds for payroll
crew only. Contractor capacity is real but settled outside dispatch, and the docs
imply an integration that does not exist.

**Fix**

Either document explicitly that contractor crew days are consumed by
`hire_contractor`'s immediate settlement and never by scheduler slots, or add a
`contractorCrewDays` input to `capacityResourcesForState` and let booked
contractor capacity raise `availableSlots` (machine id `CONTRACTOR` already flows
through the order fields). Prefer documenting the current design unless a probe
shows contractor orders queueing.

---

## F2 - MEDIUM - Machine purchases rebind only after the delivery lead time, and the capacity readout hides the pending state

**Evidence**

- `buy_machine` stamps `availableYearIndex`/`availableDay` when
  `leadTimeDays > 0` (`src/farmbench/tools/registry/machinery.ts:1177-1179`,
  `:1244-1252`).
- `machineDelivered` (`src/farmbench/engine/machinery.ts:747-755`) gates on those
  stamps, and `capacityResourcesForState` filters on it
  (`scheduler/capacity.ts:391-398`).
- `get_machinery_status` exposes the stamps (`tools/registry/machinery.ts:734-735`),
  but `Observation.capacity`/`get_action_capacity` do not.

**Impact**

An agent that buys a machine and immediately re-runs a phase sees no extra slot;
without reading the machinery status it cannot tell whether the purchase failed.
The rebinding is correct, the feedback is incomplete.

**Fix**

Add `pendingMachines: [{ machineId, availableYearIndex, availableDay }]` (or a
`machineSlotsPending` count) to the capacity observation and tool payload, and
note the lead time in `lat.md/scheduler.md#Capacity`.

---

## F3 - LOW - The session-level `capacityResources` snapshot is an inert, misleading seam

**Evidence**

- Stored on the session (`src/farmbench/runner/dispatcher.ts:391`, `:447`) and
  passed as `base` on every tool context (`:1460-1462`) and into system options
  (`:415`; `src/farmbench/engine/systems.ts:171-185`).
- Every consumer recomputes (`scheduler/index.ts:2219-2223`, `:700-704`), and
  `capacityResourcesForState` overrides crew, trucks and (with a fleet) machines
  (`capacity.ts:410-418`). Only the zero-fleet machine fallback can read it.

**Impact**

The field suggests capacity is pinned at session creation; it is not. A future
caller could start relying on the fallback by accident.

**Fix**

Remove `ToolSession.capacityResources` and pass `DEFAULT_CAPACITY_RESOURCES`
explicitly at the two fallback sites, or rename it `capacityFallback` and
document it.

---

## F4 - LOW - `DEFAULT_CAPACITY_RESOURCES` can report a phantom machine slot while crew/trucks never fall back

**Evidence**

`src/farmbench/engine/scheduler/capacity.ts:86-90` defines crew 2 / machines 1 /
trucks 1; `:405-418` uses `base.machines` only when `state.machinery.machines.length === 0`,
and always overwrites crew and trucks. `availableSlotsFor` (`:874-887`) takes
`min(machines - used, crewSlots - usedOperators)`.

**Impact**

A zero-fleet farm reports one machine-hour of capacity with nothing to bind; the
docs call this a floor, not a phantom slot (`lat.md/scheduler.md#Capacity`).

**Fix**

Return 0 machines for an empty fleet and keep `base` only as an explicit
caller fallback; add the unit test described in stage 6.

---

## F5 - LOW - `createSession` computes `phaseCapacity` and discards the result

**Evidence**

`src/farmbench/runner/dispatcher.ts:406-409` calls
`phaseCapacity(sessionRun.state.clock, capacityResourcesForState(...))` with no
assignment; its only effect is input validation (`capacity.ts:480-489`).

**Fix**

Use the value to seed the session's first capacity readout, or replace it with an
explicit validation call and a comment.

---

## F6 - LOW - Slot count and effective crew hours move differently for a new hire, undocumented

**Evidence**

`capacity.ts:411` sets `crew: 1 + employed` immediately, while
`:371-390` scales `effectiveCrewHoursFactor` by the onboarding ramp; the 14-day
ramp is stated in `hire_worker`'s description
(`tools/registry/labor.ts:322`) but not in `lat.md/scheduler.md#Capacity`.

**Fix**

Add one sentence to the Capacity section: a hire adds a slot immediately but
hours ramp over onboarding; fatigue applies to the owner.

---

## What works (no finding)

- Resources are re-derived from live state on every tick and tool call
  (`scheduler/index.ts:2219-2223`, `:700-704`; `dispatcher.ts:1460-1462`).
- `phaseCapacity` is a pure function of current resources and is live on dispatch
  (`scheduler/index.ts:2233`, `:737`).
- Purchases are real state mutations (`labor.ts:316-343`;
  `machinery.ts:1177-1252`; `equipment-acquisition.ts:53-79`).
- `DEFAULT_CAPACITY_RESOURCES` is not frozen into sessions
  (`capacity.ts:362-425`).
