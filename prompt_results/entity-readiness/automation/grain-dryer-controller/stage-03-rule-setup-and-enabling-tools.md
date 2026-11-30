# Stage 3 — Rule setup and enabling tools (`grain_dryer_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Rule kinds include `overnight_work_continuation` | `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (370–377) | source-verified |
| `set_automation` validates `assetId` against profile `ruleKind` | `operations.ts#set_automation` (436–465) | source-verified |
| Asset resolves by rule kind | `automation-assets.ts#assetForRule` (294–309), `#boundAssetIdsForRules` (318–335) | source-verified |

## Complete trace

`set_automation` accepts `ruleType`/`rule_type`/`kind`; unknown → `VALIDATION_ERROR` with `allowed`. An optional `assetId` must match `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind === 'overnight_work_continuation'`; unknown id → `UNKNOWN_ID`, conflicting enabled rule → `VALIDATION_ERROR`. Persisted rule carries field/herd/asset scope. `assetForRule` selects the serviced controller; `boundAssetIdsForRules` binds it (this kind is not skipped, unlike `irrigation_timer`). An unbound rule emits `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` naming `buy_automation` (`automation.ts:531–545`). Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 3 — Rule setup and enabling tools (`grain_dryer_controller`)** is **fully functional** against current source. Live symbols for this path include `drying.ts#MAX_DRYING_AIR_TEMP_C`, `automation-effects.ts#autoGrainDrying`, `planDryerBatch`, `dryerBatchFuelGallons`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
