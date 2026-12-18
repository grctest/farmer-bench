# Stage 7 — Safety, PPE and health

**Gates assessed:** Reachable, Executed, Effective, Observable/recoverable. **Result: Pass with caveat (F-L1).** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Foreman can be injured | `engine/labor-system.ts#rollInjury` :245-309 invoked for every employed worker at Night :826-861; injury kinds sprain/strain/laceration/heat_stress | source-verified |
| Injury gates availability | `engine/labor.ts#workerAvailable` :499-510 (`injury === undefined`); `assign_task` :1182-1195 and `operatorQualifiedForOperation` :306-309 refuse injured hand | source-verified |
| Fatigue interacts with injury risk | `ergonomicInjuryRate(hoursWorked, worker.fatigue, ppeFactor, certified)` and `serious = !certified && worker.fatigue > 60` (`labor-system.ts:261-269`) | source-verified |
| PPE/cert requirements for machine-adjacent work | `ppeStatus(state).factor` :262; certification gate in `operatorQualifiedForOperation` :330-371 and `planChore` :987-1006; specialty gate caveat F-M4 | source-verified |
| Illness also removes foreman | `rollWorkerIllness` :316-348 (seeded 0.003/day), gates `workerAvailable`; `WORKER_ILLNESS` notice :862-876 | source-verified |
| Injured foreman's queued work is recoverable | scheduler reassigns an unavailable delegated operator and emits `WORK_ORDER_REASSIGNED` (`scheduler/index.ts:1404-1415`); notification of paused operator names `rest_worker` + `delegate_work_order` (`observe-views.ts:4930-4936,4962-4978`) | source-verified |
| Comp claim priced/posted | `workersCompClaimCents`/`workersCompFarmCostCents` (`labour-management.ts:798-834`), Night posting :1017-1060 | source-verified |
| Hazard not observable to agent | `rollInjury` is private; no tool publishes the seeded rate/PPE factor | source-verified (F-L1) |

## Complete trace

- **Public tool/action + schema:** `get_worker_exposure`, `schedule_safety_inspection`, `complete_safety_inspection` (labor registry :2085-2262); `rest_worker`, `delegate_work_order`, `manage_workforce action=certify`.
- **Registration/availability:** labor entries and delegation entries each once; `rollInjury` has no tool entry.
- **Handler:** Night `createLaborSystem` rolls injury/illness and posts comp claims; `rest_worker`/`set_worker_schedule` support recovery.
- **Engine mutation:** `WorkerState.injury`/`illness`, `daysRemaining`, `withheldPayCents` unaffected, `ledger`/`cash` for covered claims.
- **Scheduler/Night caller:** only Night (`isNight` guard :826-865); owner-only branches also run domain passes (`labor-system.ts:623-644`).
- **Persisted state/invariants:** `WorkerState` validated by `state/invariants.ts#assertUniqueIds` and foundation checks; injury does not corrupt pay.
- **Observation/alert:** `WORKER_INJURY`, `WORKER_ILLNESS`, `WORKER_COMP_CLAIM` notices; exposure read; no hazard-rate readout (F-L1).
- **Ledger/NAV:** covered claim costs only the deductible (`workersCompFarmCostCents`), posted to insurance/cash once per claim.
- **Exact source symbols:** `rollInjury`, `rollWorkerIllness`, `workerAvailable`, `ppeStatus`, `ergonomicInjuryRate`, `safetyIncidentRate`, `workersCompClaimCents`, `WORK_ORDER_REASSIGNED`.
- **Evidence class:** source-verified.

## Assessment

All applicable gates pass: the foreman is a real injury/illness subject, injured hands lose availability, comp claims post once, and delegated work is reassigned rather than silently completed. Caveat F-L1 (no agent-visible hazard readout) and, indirectly, F-M4 (machine-adjacent specialty gate). No runtime claim.
