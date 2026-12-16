# Stage 2 - Reachable

**Gate:** availability, prerequisites, phase locks, capacity, cash and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Hire validated, not caller-supplied | skill clamped 0.3-2.0 (`src/farmbench/engine/labour-management.ts:745-747`); shift (0,12] (`src/farmbench/tools/registry/labor.ts:487-497`); no-show [0,0.4] (`labor.ts:551-566`); morale 75 (`labor.ts:635`) | source-verified |
| Wage validated against band | band lookup and range validation at `labor.ts:434-480` | source-verified |
| Spray certs gate binding | `SPRAY_REQUIRED_CERTIFICATION='sprayer_applicator'`, `WPS_REQUIRED_CERTIFICATION='wps_handler'` (`src/farmbench/engine/scheduler/index.ts:197-203`), checked `:327-372` | source-verified |
| Haul gate | `HAUL_MIN_SKILL=0.5` (`scheduler/index.ts:200`), `cdlGateForHaul` with `FARM_CDL_EXEMPT_MILES=150` (`src/farmbench/engine/task-assignments.ts:210`, `:312`; `scheduler/index.ts:374-385`) | source-verified |
| Operator counts as capacity | `capacityResourcesForState` crew `1 + employed` (`src/farmbench/engine/scheduler/capacity.ts`) | source-verified |

## Trace

- Public tool/action: `hire_worker`, `train_worker`, `manage_workforce` (certify), `create_work_order`.
- Registry entry: labor/workforce entries.
- Schema: worker id, cert id, order args.
- Availability predicate: labor domain; employed worker.
- Handler: hire/train/certify handlers.
- Engine mutation: worker skill, certifications, shift.
- Scheduler/Night caller: `createSchedulerSystem`.
- Persisted state/invariants: `WorkerState`.
- Observation/alert: hire market and rejection data.
- Ledger/NAV settlement: hire and exam fees.
- Exact source symbols: `hireWorker`, `operatorQualifiedForOperation`, `cdlGateForHaul`.
- Evidence class: source-verified.

## Assessment

Pass. Every gate is engine-side; no caller boolean can skip a spray cert or CDL check.
