# Stage 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence (file:symbol / line) | Class |
|---|---|---|
| Hire prerequisites reachable from opening | `available: externalLaborAllowed` — `labor.ts:318`; `externalLaborAllowed` returns true unless `runConfig.allowExternalLabor === false` — `labour-management.ts:147-150`; fresh farm gets `crewHint → hire_worker` — `buildObservation` (`lat.md/machinery-labor.md:41`) | source-verified |
| Cash gate at hire | `if (state.finance.cashCents < HIRING_COST_CENTS) INSUFFICIENT_FUNDS` with `borrow_operating_line` enabling tool — `labor.ts:612-621` | source-verified |
| Operator visible to scheduler immediately | `capacityResourcesForState` crew = `1 + employed hands` — `scheduler/capacity.ts` (`lat.md/scheduler.md:47-49`); `workerAvailable` reads the just-written `WorkerState` | source-verified |
| Spray gate requires both earned certs | `SPRAY_REQUIRED_CERTIFICATION='sprayer_applicator'`, `WPS_REQUIRED_CERTIFICATION='wps_handler'`, both required — `scheduler/index.ts:197,203,367-372`; earned only via `attemptCertification` — `workforce.ts:1032-1177` | source-verified |
| Haul gate: min skill + CDL/exemption | `HAUL_MIN_SKILL = 0.5` — `scheduler/index.ts:200,374`; `FARM_CDL_EXEMPT_MILES = 150` — `task-assignments.ts:210`; `cdlGateForHaul` — `task-assignments.ts:312-342`; hire-time `cdlExemptMiles` is echoed as ignored — `labor.ts:580-583,665-667` | source-verified |
| Specialty gate: `machine_operator` minSkill 0.6 | `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` — `workforce.ts:39-45`; `SPECIALTY_FOR_OPERATION[op] = 'machine_operator'` for till/plant/harvest/haul/... — `scheduler/index.ts:248-269`; floor enforced at `scheduler/index.ts:350-355` | source-verified |
| Exhaustion gate at 90 | `workerAvailable` checks `fatigue < 90` — `labor.ts:507`; `OPERATOR_EXHAUSTED` on `fatigue >= 90` — `assign_task` (`labor.ts:1171-1181`), `delegateWorkOrder` (`delegation.ts:852-858`), activation (`registry-work-order-activation.ts:323-332`) | source-verified |
| Pre-bind cold start / trafficability / calibration | `COLD_START_REFUSED` and `FUEL_EMPTY` in the shared `machineCapabilityVerdict` — `scheduler/machine-capability.ts:266-305`; `COLD_START_UPSET_PCT=0.25`, `COLD_WEAR_MULTIPLIER=4` — `machinery.ts:1585,167`; `workWindowGateForOrder` from `work-windows.ts` | source-verified |
| Enabling tools disclosed on refusals | refuel / buy_ppe / train_worker / manage_workforce / end_day / rest_worker codes carry `enablingTool` — activation `registry-work-order-activation.ts:353-531`, `labor.ts:1174-1193` | source-verified |
| **Caveat — spray certs vs explicit specialty** | Scheduler treats earned cert pair as `spray_hand` (`scheduler/index.ts:331-336`), but activation additionally requires a separately booked `spray_hand` specialty (`registry-work-order-activation.ts:438-456`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `hire_worker`, `train_worker`, `manage_workforce` (`certify`, `specialty`, `hire`, `spray_duty`), `buy_ppe`, `refuel`, `calibrate_equipment`, `activate_work_order`, `delegate_work_order`.
- **Registration / availability:** hire gated by `externalLaborAllowed`; delegation/workforce tools appear after first hire (`lat.md/scheduler.md:88`); spray/haul/specialty are engine gates, not separate tools.
- **Handler:** hire handler enforces all bands and posts cost; `attemptCertification` charges 6,000¢ seeded exam with retry cooldown (`workforce.ts:1080-1144`); `setWorkerSpecialty` checks the floor (`workforce.ts:991-1010`).
- **Engine mutation:** `WorkerState` added; `workerSeams` gains reliability/no-show/comp/specialty; certifications persisted on `worker.certifications`.
- **Scheduler / Night caller:** `runScheduler` / `operatorQualifiedForOperation` re-check every gate at bind and each tick (`scheduler/index.ts:905-945`); Night `createLaborSystem` advances fatigue/injury/pay.
- **Persisted state / invariants:** `workerSeams` bounds (reliability/no-show 0–1, `cdlExemptMiles` 0–149) — `state/invariants-foundation.ts:455-514`; worker id uniqueness — `state/invariants.ts:1435-1443`.
- **Observation / alert:** `qualifiedOperations` from the scheduler predicate (`observe-views.ts:4744-4746`), `blockedHauls`, `nextAttemptDay`, `certAttempts` disclose the enabling path.
- **Ledger / NAV settlement:** hire cost and exam fees debit `labor`/`professional_fees`, credit `cash`; no cash is created by any refusal.
- **Exact source symbols:** `availableToolsForState`, `externalLaborAllowed`, `capacityResourcesForState`, `operatorQualifiedForOperation`, `cdlGateForHaul`, `machineCapabilityVerdict`, `attemptCertification`, `setWorkerSpecialty`, `workerAvailable`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Pass with caveat.** A correct agent can reach a hired operator from the standard opening, earn certifications, assign the `machine_operator` specialty, and face only state-derived gates. The caveat is OPE-F1 (High): after earning both spray certs, the scheduler/observation say the operator is spray-qualified while the activation handler still demands a separately booked `spray_hand` specialty — a hidden, inconsistent prerequisite on the manual binding path.
