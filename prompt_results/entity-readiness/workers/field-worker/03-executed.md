# Stage 3 - Executed

**Gate:** dispatcher routes to the real handler; work orders bind qualified resources; scheduler and Night run.

| Check | Evidence | Class |
|---|---|---|
| Binding enforces skill floor | `operatorQualifiedForOperation` checks `worker.skill < FIELD_WORK_MIN_SKILL` (`src/farmbench/engine/scheduler/index.ts:323`) | source-verified |
| Ramp hours charged | `onboardingHoursMultiplier` applied in chore hours (`src/farmbench/engine/labour-ramp.ts:93`; `task-assignments.ts:1049`) | source-verified |
| Soil test is a direct action | `soil_test` handler creates a record with sampling conditions (`src/farmbench/tools/registry/field-work.ts:1033-1175`) | source-verified |
| Night runs without crew | `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:1174`) | source-verified |

Trace: tools `create_work_order`, `assign_task`, `soil_test` · registry work-order/field-work · handler soil test/work order · mutation crop/soil state · scheduler `runScheduler` · persisted work orders and soil tests · observation field status · ledger order costs · symbols `operatorQualifiedForOperation`, `createSoilTestRecord` · source-verified.

Assessment: Pass.
