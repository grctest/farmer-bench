# Stage 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

**Section-3 stages covered:** 2 (best/worst assignment and working conditions), 3 (skills/certs/training, no separate wage band).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Hire prerequisite/roles | `registry/labor.ts#hire_worker` L314–356 — `available: externalLaborAllowed`, roles operator/field/livestock/logistics/foreman only | source-verified |
| No stockperson wage band | `catalog/data/labour/labour.json` L3–24 — four bands (machinery, field, livestock, logistics); `labour-management.ts#ROLE_WAGE_BAND` L133–139 | source-verified |
| Skill floor at assignment | `workforce.ts#setWorkerSpecialty` L996–1004 — `WORKER_NOT_EMPLOYED`, `VALIDATION_ERROR`, `SKILL_TOO_LOW` | source-verified |
| Train to floor | `registry/labor-training.ts#train_worker` L26–149, `labour-management.ts#trainWorker` L508–534 — +0.1 skill, $125, no certs | source-verified |
| Cert path | `workforce.ts#attemptCertification` L1032–1177, `#CERT_EXAM_IDS` L1180–1187 (`livestock_safety`, `vet_assistant`), `#certExamPassProbability` L1013–1026 uses stockperson floor for those certs | source-verified |
| Specialty distinct from training | `registry/labor-training.ts` L64–114 routes `certification` to `attemptCertification`; `train_worker` never sets `specialty` | source-verified |
| Gate on stock chores | `task-assignments.ts#planChore` L915–1006 — `INSUFFICIENT_SKILL`, `NEEDS_SUPERVISION`, `OPERATOR_NOT_QUALIFIED` for stockperson chores, `SPECIALTY_REQUIRED` for certs | source-verified |
| Gate on care tasks | `workforce.ts#careTaskBlocker` L277–305 — `SKILL_TOO_LOW`, `SPECIALTY_REQUIRED` (enablingTool `manage_workforce`), `OPERATOR_EXHAUSTED` | source-verified |
| Gate on herd diagnostics | `registry/herd-health.ts#run_herd_diagnostic` L69–109 — named worker must be available + `specialty === 'stockperson'`; caller `operatorSkill` ignored (`ignoredArgs`) | source-verified |
| Gate on herd-work | `registry/herd-work.ts` L104–126 uses `engine/routine-husbandry.ts#stockOperatorQualified` L151–169; caller `skill`/`fecEpg` ignored | source-verified |
| Capacity/cash gates | `animal-care.ts#husbandry_task` L489–562 — phase crew hours, `INSUFFICIENT_FUNDS`; `registry/labor.ts#assign_task` L1116+; `labor.ts#workerAvailable` L499–510; `#workerWithinDailyShiftCap` L556–588 | source-verified |
| Tool-state filtering | `registry.ts#availableToolsForState` L1054–1074 — phase, `available`, `prerequisite`, livestock-only set | source-verified |

## Trace

- **Public tool/action & schema:** `hire_worker {role, skill, hourlyWageCents, index, seasonPhase}`; `manage_workforce {action: 'hire'|'specialty'|'roster'|'certify'|'status', workerId, specialty}`; `train_worker {workerId, certification?}`; `assign_task {kind, workerId, instructionText, targetId, stopRule, escalationContact}`; `run_herd_diagnostic {herdId, kind, operatorId, allowEarly}`; `manage_herd_work {action, operatorId, ...}`; `husbandry_task {task, herdId, operatorId}`.
- **Registration/availability:** all entries in `registry.ts#orderedTools`; `hire_worker` gated by `externalLaborAllowed`; stock tools in `LIVESTOCK_ONLY_TOOLS` require `hasDomain(state, 'livestock')`; `manage_workforce` has no extra predicate.
- **Handler:** `hire_worker` → `hireWorker` (`labour-management.ts#hireWorker` L22–27) + ledger/seam writes; `manage_workforce hire` reuses it then `setWorkerSpecialty`; `train_worker` → `trainWorker` + fee ledger; cert actions → `attemptCertification`.
- **Engine mutation:** `WorkerState` on `state.labour.workers`; `WorkerSeamState.specialty`/`certAttempts`/`performanceScore` via `upsertWorkerSeam`; `LabourState.wagesPayableCents`.
- **Scheduler/Night caller:** `scheduler/index.ts#operatorQualifiedForOperation` L323–355 checks `FIELD_WORK_MIN_SKILL` and the mapped specialty floor; for unmapped operations a hired hand needs only the 0.5 field floor (see STK-02). Night `createLaborSystem` (`labor-system.ts` L568+) runs the crew pass.
- **Persisted state/invariants:** `state/foundation-seams.ts#WorkerSeamState` L418–419; `invariants-extra.ts` L1793–1794 specialty whitelist; `invariants-foundation.ts#assertWorkerSeams` L451; bounds in `FOUNDATION_BOUNDS` (32 worker seams).
- **Observation/alert:** `crewHint` for zero hired hands from `buildObservation` (`machinery-labor.md#Labor`, source `observe.ts`); `CrewReadinessObservation` publishes skill, fatigue, morale, specialty, `stockChoresQualified`; `standingDutyAlerts` names `manage_workforce`.
- **Ledger/NAV:** hire cost, training fee ($125), exam fee ($60) post `professional_fees`/cash; wages accrue from role band (no stockperson band) and settle at Night.
- **Exact symbols:** `externalLaborAllowed`, `WorkerRole`, `ROLE_WAGE_BAND`, `setWorkerSpecialty`, `trainWorker`, `attemptCertification`, `CERT_EXAM_IDS`, `careTaskBlocker`, `planChore`, `stockOperatorQualified`, `workerAvailable`, `availableToolsForState`.
- **Evidence class:** source-verified (all rows).

## Assessment

**Pass** on reachability. A correct agent can hire a `livestock` hand, train or exam to ≥0.5, assign `specialty: stockperson` through one action, and bind stock chores/care tasks/diagnostics/herd work. Sub-0.5 assignment is refused with `SKILL_TOO_LOW`; a missing specialty is refused with `SPECIALTY_REQUIRED`/`OPERATOR_NOT_QUALIFIED` and a specific `enablingTool`, never a silent default. There is no separate stockperson wage band — pay comes from the hired `livestock` band. Note STK-02: reachability of direct `manage_livestock` stock actions does not require the specialty at all, which narrows the specialty's operational effect.

## Findings raised here

STK-02 (Medium), STK-05 (Low).
