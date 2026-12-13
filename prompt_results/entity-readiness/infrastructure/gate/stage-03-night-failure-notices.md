# Stage 3 — Night failure and notices

**Result: Functional.** The Night pass is wired, seeded, once-per-year stamped and emits specific notices with enabling tools; its risk input inherits H-01.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Scheduler caller | `runNightAutomations` is invoked on the Night phase with `completedClock` and the system seed | `src/farmbench/engine/scheduler/index.ts:2232-2241` | source-verified |
| Infrastructure caller | `advanceInfrastructureNight(state, clock, seed)` is the first Night step | `src/farmbench/engine/automation.ts:498-508` | source-verified |
| Risk formula | `min(0.9, ((100 − conditionPct)/100) × 0.2 + overdueDays × 0.002)` | `src/farmbench/engine/infrastructure-assets.ts:3235-3239` | source-verified |
| Preconditions | skipped when failed, when already inspected this year, or before `dueDay` | `src/farmbench/engine/infrastructure-assets.ts:3231-3234` | source-verified |
| Seeded draw | `uniform(seed, 'machinery', day, 'infrastructure-night:<year>:<id>', 0)` | `src/farmbench/engine/infrastructure-assets.ts:3240-3246` | source-verified |
| Failure write | `failed: true`, failure date, `conditionPct − 15` (floored at 0) | `src/farmbench/engine/infrastructure-assets.ts:3247-3255` | source-verified |
| Due notices | `INFRASTRUCTURE_INSPECTION_DUE`, enabling `inspect_infrastructure_asset`, once per asset per year via `lastDueNoticeYearIndex` | `src/farmbench/engine/infrastructure-assets.ts:3258-3270`, `:3331-3352` | source-verified |
| Failure notices | `INFRASTRUCTURE_FAILED`, enabling `repair_infrastructure_asset`, once per asset per year via `lastFailureNoticeYearIndex` | `src/farmbench/engine/infrastructure-assets.ts:3271-3287`, `:3331-3352` | source-verified |
| Kind-specific code | second notice `infrastructureFailureCode('gate') === 'INFRASTRUCTURE_FAILED_GATE'` carrying `failedAssetIds` and the repair tool | `src/farmbench/engine/infrastructure-assets.ts:3353-3367`; `src/farmbench/engine/infrastructure-service.ts:290-295` | source-verified |
| Stamp clearing | inspection clears the due stamp; repair clears both stamps so a later failure notifies again | `src/farmbench/engine/infrastructure-assets.ts:284-315` | source-verified |
| Pump exposure | the pass ends with `applyPumpDependentOrderExposure` (no gate role) | `src/farmbench/engine/infrastructure-assets.ts:3370-3373` | source-verified |

## Trace

Night tick → scheduler → `runNightAutomations` → `advanceInfrastructureNight`. A gate past its due day and not yet inspected draws the `machinery` stream; a hit persists the failure and posts `INFRASTRUCTURE_FAILED` plus `INFRASTRUCTURE_FAILED_GATE`, both naming `repair_infrastructure_asset`; a miss posts `INFRASTRUCTURE_INSPECTION_DUE` naming `inspect_infrastructure_asset`. The state change (failed flag + condition loss) and the notice are written in the same pass, so a notice is never the only consequence, and a silent failure is impossible while a notice is emitted. The notice ids are index-based but passed through `uniqueNoticeId` against the existing notice list.

## Note

The risk formula itself is exact. Its overdue term uses the defective `infrastructureOverdueDays` from H-01, so a gate inspected in a prior year rolls at the 0.9 cap rather than at a near-zero risk on its due date. That is attributed to H-01 (stage 2), not re-counted here.
