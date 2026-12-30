# Stage 11 — Observation, status and the next enabling tool

**Verdict: Fully functional (source-verified).** `buildObservation`/`runTick` disclose the operator's role, skill, certs, specialty, fatigue, hours, wage, no-show risk and blocked work; rejection payloads and alerts name the specific gate and the next enabling action. Recovery requires no hidden state.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `get_observation`, `get_worker_exposure`, `get_worker_performance`, `get_hire_market`, `get_task_queue`, `get_delegation_status` | Pass |
| **Reachable** | Read-only observation tools are available across phases (`phase: '*'` for constant reads) | Pass |
| **Executed** | `buildObservation` reads persisted worker seams and state; `runTick` publishes it | Pass |
| **Effective** | Fields come from persisted state, not caller labels; blocked work is derived from live predicates | Pass |
| **Observable** | Full worker field set plus alert `enablingTool` and `data.enablingTask` on rejections | Pass |
| **Durable** | Observations are derived each tick; no hidden recovery mutation | Pass |

## Complete trace

- **`buildObservation`** (`src/farmbench/engine/observe.ts`) and `observe-views.ts` worker view: `role`, `skill`, `certifications`, `specialty`, `fatigue`, `hoursUsedToday`, `shiftHours`, `overtimeMultiplier`, `hourlyWageCents`, `noShowProb`, `resignationRisk`, `morale`, `performance` (score/tier), `certAttempts`, `certExamPassProbabilities`, `cdlExemptMiles`, `injury/illness`, `qualifiedOperations`, `blockedHauls`, `activeLoad`, `queuedHauls`, `reviewThreshold`, `autoVerify`, `taskReviewScore`.
- **Calibration / machine:** machine alerts published by `observe-alerts.ts` map `CALIBRATION_STATUS`, `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `IRRIGATION_UNCALIBRATED`, `CULTIVATOR_DEPTH_UNCALIBRATED`, `TYRES_UNCALIBRATED` to `enablingTool: 'calibrate_equipment'` (lines 5680–5687); `check_machine_configure` returns `calibrationEnablingTool`.
- **Exposure / capacity:** `get_worker_exposure` reports PPE, heat factor, strain exposure, incidents, crew hours, reserve-adjusted schedulable hours, owner hours, crew pool and work window.
- **Rejections:** activation/delegation rejections carry `enablingTask` text (e.g. `'reassign the order to another qualified worker'`), and `WORK_ORDER_PAUSED` notices include the `delegate_work_order` → `resume_work_order` path. Hiring returns `WAGE_OUT_OF_BAND` with min/max, `CATALOG_REQUIRED` with role, and cert validation points at `manage_workforce`.
- **Next enabling tools:** training (`train_worker`), certification (`manage_workforce`/`certify`), rest (`rest_worker`), reassign (`delegate_work_order`), re-activate (`resume_work_order`), calibrate (`calibrate_equipment`), refuel (`refuel_machine`), hire (`get_hire_market` → `hire_worker`).
- **Recovery:** all blocked states are visible in notices/observation and recoverable with a public tool; no hidden caller state is needed.

## Findings

- None. (The OPE-01 schedule-patch defect is an input semantics issue, not an observation gap.)
