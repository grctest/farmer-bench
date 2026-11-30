# Stage 11 — Failure modes and recovery (`irrigation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Rejection | Exact source symbol | Evidence class |
| --- | --- | --- |
| SCALE_NOT_MET / CAP / FUNDS / duplicate | `automation-assets.ts#buyAutomationAsset` (154–170) | source-verified |
| UNKNOWN_PRODUCT / UNKNOWN_FIELD / UNKNOWN_ID / VALIDATION_ERROR | `operations.ts` (862–863, 427–443, 379–384) | source-verified |
| field_missing / above_threshold / automation_stale / power_unavailable / already_scheduled | `automation.ts` (401–489) | source-verified |

## Complete trace

All rejections return unchanged state with specific codes; no cash or inventory is minted. The timer branch handles missing field, above-threshold moisture, stale proposed orders (auto-cancelled), no power (named enabling tool) and duplicate pending orders. `set_automation` validates field/herd ids and asset bindings. Failed Night executions are recorded in `executions` with reasons. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 11 — Failure modes and recovery (`irrigation_controller`)** is **fully functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
