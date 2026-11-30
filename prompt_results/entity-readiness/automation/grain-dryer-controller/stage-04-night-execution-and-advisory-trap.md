# Stage 4 — Night execution and the advisory trap (`grain_dryer_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Scheduler Night caller | `scheduler/index.ts#createSchedulerSystem` (1869–1876) | source-verified |
| Rule-bound asset executes once | `automation.ts` (522–581), asset loop (588–626) | source-verified |
| Advisory-only rule no-ops | `automation.ts` (531–545) | source-verified |

## Complete trace

At Night, a non-irrigation `overnight_work_continuation` rule resolves its asset via `assetForRule`. Missing asset → `no_execution_seam` + advisory notice (no mutation); no power/backup → `power_unavailable` + notice (547–562); otherwise `executeAutomationAsset` runs and `wornAssets` prevents a second execution. The asset loop skips unbound assets (`no_enabled_rule`). `advancePowerNight` runs after evaluation (640). Control case (no asset, no power, no rule) leaves state unchanged. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
