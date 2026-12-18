# Stage 4 — Assignment gate

Question: does `evaluateWorkSafety` refuse uncertified assignments and does `recordSafetyIncident` book a real loss?

## What works

- **source-verified** `src/farmbench/engine/safety.ts#evaluateWorkSafety` returns a `SafetyGate`
  with reasons: spraying without `sprayer_applicator` is a label violation, and
  `pesticide_handling` / equipment / CDL hauling without the required certificate is a
  regulatory block. `requiredSafetyCertification` is an exhaustive task match.
- **source-verified** the gate is live at the work-order boundary: spray activation checks
  `pesticide_handling` (`src/farmbench/tools/registry-work-order-activation.ts:380–402`) and haul
  distance goes through `cdlGateForHaul` (`src/farmbench/engine/task-assignments.ts:311–342`,
  called from `registry-work-order-activation.ts`).
- **source-verified** PPE gates are real and reject caller flags: machine work requires
  `ppeHazardFactor(state) < 1` and spray requires an `applicator_respirator` line in stock
  (`registry-work-order-activation.ts:490–532`), with a caller-declared `ppe` echoed as ignored.
- **source-verified** `recordSafetyIncident` (`safety.ts:159–223`) increments the incident count,
  debits `professional_fees` by `SAFETY_INCIDENT_COST_CENTS` (5,000), splits cash vs.
  `accounts_payable` by affordability and emits a `SAFETY_INCIDENT` notice. The prompt's
  "incident under-booking" claim is verified resolved.
- **source-verified** declared credentials are refused at hire (`registry/labor.ts:499–515`:
  any non-empty `certifications`/`certs` argument is a `VALIDATION_ERROR` pointing at
  `manage_workforce`), and the chore path requires `sprayer_applicator` + `wps_handler` for
  `spray` chores (`src/farmbench/engine/task-assignments.ts:987–1005`).

## Gaps

- **source-verified** `evaluateWorkSafety` ignores heat, fatigue and PPE (carried F6). Those are
  only partially covered elsewhere: activation refuses fatigue ≥ 90 and machine/spray work
  without PPE, but there is no heat refusal and no `rest_worker` hint from the gate itself.
- **source-verified** the `equipment_operation` task has no live caller. `grep` finds
  `requiredSafetyCertification(... 'equipment_operation')` only in its own definition
  (`safety.ts:112`), so `equipment_training` never gates machine operation; the only machine
  gate is PPE.
- **source-verified** `loader_operation` is an ungrantable credential.
  `LOADER_TRAINING_CERTIFICATION = 'loader_operation'` (`src/farmbench/engine/labor.ts:674`) is
  not in `CERT_EXAM_IDS` (`src/farmbench/engine/workforce.ts:1180–1187`), hire rejects declared
  certificates, and `trainWorker` never grants one. `loaderOperatorSafetyGate` therefore always
  returns `LOADER_TRAINING_REQUIRED` for a hired hand at
  `src/farmbench/engine/scheduler/machine-capability.ts:486–501`.
- **source-verified** there is no agent tool to inspect, report or contest a safety incident;
  `recordSafetyIncident` is engine-only, called from two infrastructure-asset paths.
- **source-verified** `schedule_safety_inspection` charges 5,000 cents per booking
  (`registry/labor.ts:2178–2194`) but the completion marker is once per crop year
  (`safety.ts:317–330`). Booking a second inspection in the same year (or booking after
  completing one) burns cash with no additional benefit, and completion does not check the
  booked `dueDay`.
- **source-verified** `safetyInspectionDue` (`safety.ts:244–266`) has no production caller; the
  only due logic is the alert at `src/farmbench/engine/observe-alerts.ts:923–938`, which warns from
  day 30 of every year without reading the last inspection day.

## Fix

- `src/farmbench/engine/safety.ts#evaluateWorkSafety`: add refusal reasons for a heat factor
  above a published ceiling with no rest action (`enablingTool: 'rest_worker'`) and for missing
  PPE, and keep the certification gate.
- Wire `evaluateWorkSafety({ task: 'equipment_operation', ... })` into machine-order activation
  beside the PPE gate, or delete the `equipment_operation` variant.
- Add `loader_operation` to `CERT_EXAM_IDS` (and a `WORKER_SPECIALTIES` skill floor) so
  `manage_workforce action=certify` can grant it, or remove the loader certification gate.
- Expose a read-only incident list on `get_safety_status` and an explicit agent action (e.g.
  `report_safety_incident`) that writes through `recordSafetyIncident`.
- `src/farmbench/tools/registry/labor.ts#schedule_safety_inspection`: refuse when
  `safetyInspectionMarker(yearIndex)` already exists or an inspection item is already scheduled
  this year; check `dueDay` in `complete_safety_inspection`; and make the alert call
  `safetyInspectionDue` with the last inspection day.
