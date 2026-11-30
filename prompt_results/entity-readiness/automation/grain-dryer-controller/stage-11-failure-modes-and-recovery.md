# Stage 11 — Failure modes and recovery (`grain_dryer_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Rejection | Exact source symbol | Evidence class |
| --- | --- | --- |
| SCALE_NOT_MET / CAP / FUNDS / duplicate | `automation-assets.ts#buyAutomationAsset` (154–170) | source-verified |
| UNKNOWN_PRODUCT / UNKNOWN_ID / VALIDATION_ERROR | `operations.ts` (862–863, 441–443, 379–384) | source-verified |
| no_execution_seam / power_unavailable | `automation.ts` (531–562) | source-verified |
| AUTOMATION_NO_DRYER_FUEL / AUTOMATION_NO_CASH | `automation-effects.ts` (441–465) | source-verified |

## Complete trace

Every rejection returns unchanged state with a specific code; no cash/inventory mint. The drying effect refuses an unaffordable or over-tank batch before posting any ledger entry. Duplicate purchase is refused at the tool boundary (`PRECONDITION_FAILED` + `ALREADY_INSTALLED`). Failed Night executions are logged with reasons. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 11 — Failure modes and recovery (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
