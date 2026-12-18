# Stage 2 — Qualification gate

**Question:** does `operatorQualifiedForOperation` gate binding by skill and authority for the
operation?

**Contract (`lat.md`):**
- `lat.md/scheduler.md#Scheduling loop` — hired hands "must be employed, clear the field-work
  skill floor, satisfy the mapped specialty (earned spray credentials count as `spray_hand`),
  and stay inside the 1.5x daily shift cap; foremen are barred from the delegate-work operations",
  with a CDL gate for `haul`/`transport_machine`.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` — closed specialties
  with skill floors, spent authority, standing-duty rosters.
- `lat.md/environmental-systems.md#Worker safety` — four published safety certifications and
  `evaluateWorkSafety` as the certification gate.

## What works (source-verified)

`engine/scheduler/index.ts#operatorQualifiedForOperation` (:275-389) is a live, enforced predicate:

- Owner branch (:282-298): fatigue >= 90 refuses; `haul`/`transport_machine` require
  `cdlGateForHaul` clearance with `FARM_CDL_EXEMPT_MILES`.
- Hired branch: `employed` (:302), foreman blocklist (`foremanCanAssignOrder`, :303-305),
  `workerAvailable` — fatigue/injury/illness/time-off (:309), `workerWithinDailyShiftCap` (:313-317),
  `workerCommittedToSprayDuty` (:320-322), `FIELD_WORK_MIN_SKILL` (:323), the operation→specialty
  map with earned spray+WPS credentials satisfying `spray_hand` (:327-346), the specialty
  `minSkill` floor (:350-355), `withinSpendAuthority` (:356-366), spray certification (:367-372),
  and haul skill + CDL (:373-387).

**Live-caller chain (including callers):**
- `engine/systems.ts#createStandardSystems` (:161) → `createSchedulerSystem`
  (scheduler/index.ts:2282) → `runScheduler` via :2528 → active-order re-check (:941-946),
  queued candidate selection (:1283-1288, :1296-1301), preemption (:1318-1323, :1358-1363,
  :1368-1373), in-tick resume (:1807, :1909, :1919), night resume plan (:2256).
- `tools/registry/scheduler.ts#activate_work_order` (:388, :442) →
  `tools/registry-work-order-activation.ts#activateOperationWorkOrder` → shared helper (:461).
- `tools/registry/delegation.ts#delegate_work_order` (:297), `tools/registry/animal-care.ts`
  (:2338), `tools/livestock/registry-livestock.ts` (:1376), and the observation layer
  (`observe-views.ts:2106, 4729, 4745, 5352`). A published helper with no caller is **not** the
  case here.

Supporting named helpers all have live callers: `evaluateWorkSafety` (activation.ts:380,
task-assignments.ts:320), `workerCommittedToSprayDuty` (scheduler/index.ts:320),
`withinSpendAuthority` (scheduler/index.ts:358, delegation.ts:863/866),
`workerSkillFactor` (crop-completion-harvest.ts:1379, labor.ts:1251, registry-livestock.ts:1747),
`nightLightsForState` (capacity.ts:400).

## What is broken or missing

- **F3 (Low).** The predicate returns `boolean` (:280), so neither the agent nor the refusal
  payload learns *which* rule failed. `activateOperationWorkOrder` re-derives the reason from
  scratch (:463-487) to choose `SPECIALTY_REQUIRED` vs `INSUFFICIENT_SKILL`.
- **F4 (Low).** `activateOperationWorkOrder` also repeats the fatigue/injury/certificate/
  specialty/shift-cap checks inline (:285-416) *before* calling the shared helper (:461). Today
  they agree, but two independently maintained qualification authorities can drift.
- **F1 (Medium, owner only).** The owner branch checks fatigue >= 90 only (:283); the booking
  path checks `ownerWellbeingScore(...) < 30` as well (`registry-work-order-activation.ts:288-300`).
  See [03-fatigue-gate.md](03-fatigue-gate.md).

## Fix

- Change the signature to `{ ok: boolean; reason?: OperatorDisqualification }` and thread `reason`
  into the refusal `data` and the observation `disqualifiers`.
- Make the activation gate consume that structured reason instead of re-deriving it, and delete
  its duplicated worker-side checks while keeping booking-only checks (owner wellbeing, owner
  hours, PPE).

**Evidence:** source-verified; no runtime probe (per operator constraint).
