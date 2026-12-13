# Stage 3: Night failure and notices

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Night caller | `advanceInfrastructureNight` from `runNightAutomations` | `src/farmbench/engine/automation.ts:507`; `src/farmbench/engine/infrastructure-assets.ts:3217` | source-verified |
| Risk | `min(0.9, ((100-condition)/100)*0.2 + overdue*0.002)` | `infrastructure-assets.ts:3236-3260` | source-verified |
| Seeded draw | `uniform(seed,'machinery', day, 'infrastructure-night:<year>:<id>')` | `infrastructure-assets.ts:3240-3246` | source-verified |
| Failure write | failed + dates + -15 condition | `infrastructure-assets.ts:3247-3256` | source-verified |
| Due notice | `INFRASTRUCTURE_INSPECTION_DUE` once per asset per year, `inspect_infrastructure_asset` | `infrastructure-assets.ts:3262-3298` | source-verified |
| Failure notice | `INFRASTRUCTURE_FAILED` and `INFRASTRUCTURE_FAILED_CULVERT` once per year, `repair_infrastructure_asset` | `infrastructure-assets.ts:3299-3400` | source-verified |

Every notice follows a real state change and carries the asset id and enabling
tool; ids are deduplicated with `uniqueNoticeId`. Stage verdict: **fully
functional**.
