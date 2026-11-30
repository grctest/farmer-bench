# Stage 7 — Power and load (`grain_dryer_controller`)

**Gate: fully functional (source-verified), with shared schema gap A-F1.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| 8 kW from profile | `automation-profiles.ts:129` → `automation-assets.ts#automationLoadKw` (259–267) | source-verified |
| Backup/grid gating | `#automationLoadWithinBackup` (270–274), `power-system.ts#powerAvailable` (155–164) | source-verified |

## Complete trace

Both Night loops gate on `powerAvailable && automationLoadWithinBackup` (`automation.ts:547, 601`); no usable backup emits `power_unavailable` + `POWER_UNAVAILABLE` naming `refuel_generator`/`buy_automation`. `get_power_status` exposes load, reserve and `lowReserveAlert` (live callers `operations.ts:1039`, `observe-views.ts:2656`). **A-F1 [Low]:** handler reads `generatedKwh` (`operations.ts:1009`) but generated closed schema omits it (`input-schema-fallbacks.json#tools["get_power_status"]=["action"]`, `registry.ts#fallbackInputSchema` 256–269). See `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 7 — Power and load (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
