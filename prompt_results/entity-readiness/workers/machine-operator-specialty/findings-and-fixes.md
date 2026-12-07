# Machine-operator findings

Ranked Critical / High / Medium / Low. No Critical or High findings were established from source.

## MO-01 — Scheduler grounds machines at condition 0, not "below 40"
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
- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** the only hiring module on disk is
  `src/farmbench/engine/labour-management.ts` (`hireWorker:22`, `hireMarketCandidate:717`).
- **Why it matters:** documentation drift; following the old path finds nothing.
- **Fix:** update references to the British-spelling module and state it is the single live hiring
  authority.
- **Positive regression:** docs resolve to `labour-management.ts`.
- **Negative regression:** no duplicate `labor-management.ts` is introduced.

## MO-03 — Overdue service is not proven to hard-block binding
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
