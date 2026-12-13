# Stage 3 — Night failure and notices

**Result: Functional.** The Night pass is wired, seeded, once-per-year stamped and posts specific notices with enabling tools; its overdue input inherits H-01.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Scheduler caller | `runNightAutomations` runs on the Night phase with `completedClock` and the seed | `src/farmbench/engine/scheduler/index.ts:2232-2241` | source-verified |
| Infrastructure caller | `advanceInfrastructureNight` is the first Night step | `src/farmbench/engine/automation.ts:498-508` | source-verified |
| Risk formula | `min(0.9, ((100 − conditionPct)/100) × 0.2 + overdueDays × 0.002)` | `src/farmbench/engine/infrastructure-assets.ts:3235-3239` | source-verified |
| Preconditions | skipped when failed, inspected this year, or before `dueDay` | `src/farmbench/engine/infrastructure-assets.ts:3231-3234` | source-verified |
| Seeded draw | `uniform(seed, 'machinery', day, 'infrastructure-night:<year>:<id>', 0)` | `src/farmbench/engine/infrastructure-assets.ts:3240-3246` | source-verified |
| Failure write | `failed`, failure date, `conditionPct − 15` (floored at 0) | `src/farmbench/engine/infrastructure-assets.ts:3247-3255` | source-verified |
| Due notice | `INFRASTRUCTURE_INSPECTION_DUE`, enabling `inspect_infrastructure_asset`, once per asset per year | `src/farmbench/engine/infrastructure-assets.ts:3258-3270`, `:3331-3352` | source-verified |
| Failure notice | `INFRASTRUCTURE_FAILED`, enabling `repair_infrastructure_asset`, once per asset per year | `src/farmbench/engine/infrastructure-assets.ts:3271-3287`, `:3331-3352` | source-verified |
| Kind-specific code | `INFRASTRUCTURE_FAILED_PUMP` with `failedAssetIds` and the repair tool | `src/farmbench/engine/infrastructure-assets.ts:3353-3367`; `infrastructure-service.ts:290-295` | source-verified |
| Pump exposure tail | `applyPumpDependentOrderExposure` runs at the end of the pass | `src/farmbench/engine/infrastructure-assets.ts:3370-3373` | source-verified |

## Trace

Night tick → scheduler → `runNightAutomations` → `advanceInfrastructureNight`: an uninspected pump past day 110 draws the `machinery` stream; a hit persists the failure and posts `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_PUMP` naming `repair_infrastructure_asset`, a miss posts `INFRASTRUCTURE_INSPECTION_DUE` naming `inspect_infrastructure_asset`. The state change and the notice share the pass, so a notice is never the only consequence and a failure is not silent.

## Note

The risk formula is exact; its overdue term consumes the defective clock from H-01 (a pump inspected last year rolls near the 0.9 cap on its due date). Attributed to H-01, not re-counted. The exposure tail's effectiveness is H-03 (stage 4).
