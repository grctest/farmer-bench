# Machine-operator findings

Ranked Critical / High / Medium / Low. No Critical or High findings were established from source.

## [INVALIDATED] MO-01 — Scheduler grounds machines at condition 0, not "below 40"

- **Invalidated (enhancement pass):** `machineGrounded` is `condition < GROUNDED_CONDITION` with
  `GROUNDED_CONDITION = 40` (`src/farmbench/engine/machinery.ts:636,705-706`), and it is consumed at
  `src/farmbench/engine/scheduler/machine-capability.ts:185` and
  `src/farmbench/engine/scheduler/index.ts:1631,1711`; a machine at condition 1-39 is refused, not dispatchable.
- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/machine-capability.ts:122` (and
  `src/farmbench/engine/scheduler/index.ts:949,1629,1709`) test `machine.condition <= 0 ||
  machine.outOfService === true`. The only `< 40` gate is the loader-safety gate
  (`src/farmbench/engine/labor.ts:684`).
- **Why it matters:** the audit premise and persona state that condition below 40 grounds a
  machine. In current source a machine at condition 1–39 still binds and runs for general work,
  so an agent reasoning from the documented premise will over-estimate the protection and may
  dispatch a nearly-worn machine. Either the docs are wrong or the intended 40-floor is not
  enforced outside the loader path.
- **Fix:** either publish the true grounding threshold (`<= 0`) in docs, or apply
  `MACHINE_MIN_SERVICEABLE_CONDITION = 40` consistently in `machineCapabilityGate` and the
  scheduler binding checks, keeping the loader gate as a stricter special case.
- **Positive regression:** a machine at condition 39 is refused at binding with a specific
  `GROUNDED`/`CONDITION_TOO_LOW` code and an `repair_machine` enabling tool.
- **Negative regression:** a machine at condition 41 binds normally, and a condition-0 machine is
  always refused.

## MO-02 — Stale citation: American-spelling `labor-management.ts`

- **Severity:** Low (confirmed)
- **Evidence:** source-verified
- **Re-verified:** `src/farmbench/engine/labour-management.ts` is the only hiring module on disk
  (`hireWorker:22`, `hireMarketCandidate:717`); the American spelling appears only in prompt text
  (`prompts/plan-prompt/workers-10-machine-operator-specialty.md:78`), never in `src/` (enhancement pass).
- **File/symbol:** the only hiring module on disk is
  `src/farmbench/engine/labour-management.ts` (`hireWorker:22`, `hireMarketCandidate:717`).
- **Why it matters:** documentation drift; following the old path finds nothing.
- **Fix:** update references to the British-spelling module and state it is the single live hiring
  authority.
- **Positive regression:** docs resolve to `labour-management.ts`.
- **Negative regression:** no duplicate `labor-management.ts` is introduced.

## [INVALIDATED] MO-03 — Overdue service is not proven to hard-block binding

- **Invalidated (enhancement pass):** `machineServiceOverdue(machine)` is a hard pre-bind refusal in
  `machineCapabilityVerdict`: `DUE_SERVICE` with `enablingTool: 'schedule_maintenance'`
  (`src/farmbench/engine/scheduler/machine-capability.ts:246-256`; the 100 h / 500 km predicate is
  `src/farmbench/engine/machinery.ts:730-738`), and the Night pass auto-services overdue machines
  (`src/farmbench/engine/machinery-system.ts:2614-2645`).
- **Severity:** Low
- **Evidence:** source-verified (symbols) / not re-probed (behaviour)
- **File/symbol:** `MACHINE_SERVICE_INTERVAL_HOURS` (`machinery.ts:252`) drives hours-to-service
  arithmetic (`machinery.ts:262,751,2018`), but I found no binding check keyed on overdue service
  alone; the effective guard is condition decay.
- **Why it matters:** the premise says "overdue service raises breakdown risk or blocks binding".
  Breakdown risk via condition is plausible, but a hard block was not established.
- **Fix:** if a block is intended, add an explicit overdue-service gate to `machineCapabilityGate`
  returning `SERVICE_OVERDUE` with a `service_machine` enabling tool; otherwise document that
  service is advisory and only condition grounds a machine.
- **Positive regression:** at 100 h past service a machine returns `SERVICE_OVERDUE` before binding.
- **Negative regression:** a freshly serviced machine binds without the code.

## Not reported as defects (verified present)
- `WORKER_SPECIALTIES.machine_operator` minSkill 0.6 (`workforce.ts:32`).
- Full operation mapping (`scheduler/index.ts:241-262`).
- `COLD_WEAR_MULTIPLIER=4`, `COLD_START_UPSET_PCT=0.25` (`machinery.ts:181,1491`).
- `headerCoversCrop` (`machinery.ts:967`).
- `FUEL_RESERVE_LOW` alert (`machinery.ts:1363`).
- Capability gate codes `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY`
  (`scheduler/machine-capability.ts:275`).

## New findings (enhancement pass)

## NEW-01 — `assign_task` enforces the specialty only for `stockperson`

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/task-assignments.ts:852-870` (gate fires only when
  `requiredSpecialty === 'stockperson'`), `:453-465`
  (`SPECIALTY_TASK_REQUIREMENTS.harvest_support = 'machine_operator'`,
  `ditch_mowing = 'machine_operator'`), `src/farmbench/engine/foundation-seams.ts:79-98`
  (`TASK_KINDS` contains both), `src/farmbench/tools/registry/labor.ts:1101-1127` (`assign_task`
  accepts any `isTaskKind`).
- **Why it matters:** an agent can book a hand with no `machine_operator` specialty on
  `assign_task kind=harvest_support` or `ditch_mowing`, even though the same kind is mapped to that
  specialty in `SPECIALTY_TASK_REQUIREMENTS`. The qualification gate therefore depends on which
  entry point is used (work order vs generic chore), and the specialty's `minSkill 0.6` floor is not
  applied on the chore path. The same root cause is milker MK-01 (`milking` bypass).
- **Fix:** generalise the check to `requiredSpecialty !== undefined &&
  assignedSpecialty !== requiredSpecialty`, keeping the spray certification branch
  (`:871-892`) as the stricter path; fix it once in `planChore` so the milker report shares it.
- **Positive regression:** a non-specialist is refused `harvest_support` and `ditch_mowing` with
  `OPERATOR_NOT_QUALIFIED` and `enablingTool: manage_workforce`.
- **Negative regression:** a `machine_operator` at skill 0.6 is accepted, and `spray` still requires
  both applicator certificates in addition to the specialty.

## Enhancement pass summary

- MO-01 - **invalidated** (Medium): grounding below condition 40 is enforced through
  `machineGrounded` (`machinery.ts:636,705-706`; `machine-capability.ts:185`;
  `scheduler/index.ts:1631,1711`).
- MO-02 - **confirmed** (Low): `labour-management.ts` is the only hiring module.
- MO-03 - **invalidated** (Low): `DUE_SERVICE` is a hard binding gate
  (`machine-capability.ts:246-256`).
- NEW-01 - **new** (Medium): `assign_task` specialty gate only covers `stockperson`
  (`task-assignments.ts:852-870`).
- Corrected stage claims: combine setting-window consumers and persisted harvest loss are
  source-verified (`crop-completion-harvest.ts:790-849`), not committed-artifact only; stage 8
  coaching exists (`worker-performance.ts:132-188`). No runtime probe was performed.
