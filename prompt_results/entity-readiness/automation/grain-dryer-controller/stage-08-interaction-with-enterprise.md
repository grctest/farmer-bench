# Stage 8 — Interaction with the enterprise it serves (`grain_dryer_controller`)

**Gate: pass (with documented D-F1 caveat).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Wet-hold/moisture seam | `automation-effects.ts#autoGrainDrying` (397–432), `clearWetClockIfDry` (471) | source-verified |
| Control Night no-op | `automation.ts#runNightAutomations` (384–391, 627–641) | source-verified |
| Named downstream reads | `automation-effects.ts#autoFeed` (106–118), `#autoMilking` (229–237) | source-verified |

## Complete trace

Control case (no asset/power/rule) leaves state unchanged. The named downstream comparisons — feeder `inventory −kg` → `feedReserveKg +kg`, milker `missedMilkings:0`/`lastMilkDay` — confirm the pattern of real persisted deltas; the dryer writes real `moisturePct` and an energy ledger entry. Wet-hold clock is cleared when a lot reaches dry (`clearWetClockIfDry`, 471). A failed/unpowered controller emits a specific reason with an enabling tool, so the lot is not silently declared dry. D-F1 means the rate may be provisional rather than the persisted dryer equipment's rate. Evidence: source-verified; runtime not probed.

No independent finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 8 — Interaction with the enterprise it serves (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
