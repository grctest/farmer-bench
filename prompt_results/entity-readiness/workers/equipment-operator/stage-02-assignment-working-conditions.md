# Stage 2 — Best and worst assignment and working conditions

The scheduler enforces every documented operator gate with specific refusals: spray cert pair, haul skill plus CDL/exemption, specialty floor, availability, the daily seam and the shift × 1.5 cap. Cold-start refusal is visible before binding.

## Evidence matrix

| Gate | Exact source symbol | Code | Evidence |
|---|---|---|---|
| Unified qualification | `operatorQualifiedForOperation` `scheduler/index.ts:287-400` | boolean gate at binding and each tick | source-verified |
| Spray cert pair | `SPRAY_REQUIRED_CERTIFICATION = 'sprayer_applicator'` (`195`), `WPS_REQUIRED_CERTIFICATION = 'wps_handler'` (`201`), checked `373-398` | unqualified | source-verified |
| Haul skill | `HAUL_MIN_SKILL = 0.5` (`198`), checked `385-388` | unqualified | source-verified |
| CDL/exemption | `FARM_CDL_EXEMPT_MILES = 150` (`task-assignments.ts:215`) via `cdlGateForHaul` (`scheduler/index.ts:389-398`) | unqualified | source-verified |
| Specialty floor | `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`workforce.ts:42`), `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:252-270`), checked `335-365` | unqualified | source-verified |
| Availability | `workerAvailable` (`labor.ts:465-476`) incl. fatigue < 90 and hours ≤ shift × 1.5 (`scheduler/index.ts:312-327`) | unqualified | source-verified |
| Daily seam | `workerWithinDailyShiftCap` (`scheduler/index.ts:324-327`, `labor.ts:536-555`) | unqualified | source-verified |
| Cold start | `machine-capability.ts:262-290` | `COLD_START_REFUSED` with `enablingTool: refuel` | source-verified |
| Due service | `machine-capability.ts:235-251` | `DUE_SERVICE` with `schedule_maintenance` | source-verified |
| Fuel | `machine-capability.ts:290-310` | `FUEL_EMPTY` | source-verified |

## Trace

- Public action: `start_work_order`, `activate_work_order`, `delegate_work_order`.
- Handler: scheduler binding; activation registry.
- Engine mutation: order `operatorId` only after gates pass.
- Scheduler/Night: qualification re-checked each tick.
- Persisted state/invariants: `workOrders.operatorId`.
- Observation/alert: rejection code with enabling tool.
- Ledger/NAV: none on rejection.
- Evidence: source-verified.

## Findings

None. Every documented worst case is refused in code, and the refusal data names the next enabling action.

## Verdict

**Fully functional.**
