# Stage 3: Night failure and notices

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Night caller | `advanceInfrastructureNight` from `runNightAutomations` | `src/farmbench/engine/automation.ts:507`; `src/farmbench/engine/infrastructure-assets.ts:3217` | source-verified |
| Risk | `min(0.9, ((100-condition)/100)*0.2 + overdueDays*0.002)` for uninspected, unfailed assets | `infrastructure-assets.ts:3236-3260` | source-verified |
| Seeded draw | `uniform(seed,'machinery', day, 'infrastructure-night:<year>:<id>')` | `infrastructure-assets.ts:3240-3246` | source-verified |
| On failure | sets failed + dates + -15 condition | `infrastructure-assets.ts:3247-3256` | source-verified |
| Due notices | `INFRASTRUCTURE_INSPECTION_DUE` once per asset per year (`lastDueNoticeYearIndex`) with `inspect_infrastructure_asset` | `infrastructure-assets.ts:3262-3298` | source-verified |
| Failure notices | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_<KIND>` once per asset per year, with `repair_infrastructure_asset` | `infrastructure-assets.ts:3299-3400` | source-verified |

A failure always changes state (condition and `failed`) before any notice, and
notices carry the failed asset id and enabling tool. Notice ids are unique via
`uniqueNoticeId`. Stage verdict: **fully functional**.
