# Stage 2 - Reachable

**Gate:** availability, prerequisites, phase locks, capacity, cash and enabling tools let a correct agent arrive without hidden state.

| Check | Evidence | Class |
|---|---|---|
| Skill floor for field work | `FIELD_WORK_MIN_SKILL = 0.5` (`src/farmbench/engine/labour-ramp.ts:14`) consumed by `TASK_KIND_SPECS` (`src/farmbench/engine/task-assignments.ts:76-125`) and scheduler | source-verified |
| Ramp is live | `ONBOARDING_RAMP_DAYS = 14` (`labour-ramp.ts:6`), `ONBOARDING_HOURS_MULTIPLIER = 1.25` (`:21`), vague multiplier 1.5 (`task-assignments.ts:197`) | source-verified |
| Shift validated | (0,12] at hire and assignment (`labor.ts:487-497`, `:994-1014`) | source-verified |
| Soil test reachable | `soil_test` entry in `field-work.ts:1033+` | source-verified |

Trace: tools `hire_worker`, `assign_task`, `soil_test` · registry labor/field-work · availability phase windows · handler soil test · mutation field soil tests · Night rotation · persisted `field.soilTests` · observation field status · ledger wages · symbols `FIELD_WORK_MIN_SKILL`, `onboardingRampDays` · source-verified.

Assessment: Pass.
