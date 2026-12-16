# Stage 5 - Observable and recoverable

**Gate:** observations disclose state, prerequisites and next enabling tool; rejections specific and non-destructive.

| Check | Evidence | Class |
|---|---|---|
| Worker fields published | skill, reliability, no-show, comp in `get_hire_market`/worker status (`src/farmbench/tools/registry/labor.ts:700-752`) | source-verified |
| Ramp status exposed | `onboardingDays`, `rampDaysRemaining` (`labor.ts:742-746`) | source-verified |
| Specific codes | `OPERATOR_EXHAUSTED`, `VALIDATION_ERROR` with field/reason, `HEADCOUNT_EXCEEDED` | source-verified |
| Non-destructive | refusals return original state | source-verified |

Trace: tools `get_hire_market`, `get_worker_performance`, `get_field_status` · observe entries · read-only · observation payloads · no ledger · symbols `onboardingRampDaysRemaining` · source-verified.

Assessment: Pass.
