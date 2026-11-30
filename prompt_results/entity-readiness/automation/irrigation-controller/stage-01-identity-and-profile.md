# Stage 1 — Identity and profile (`irrigation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Kind published once | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` (line 18) | source-verified |
| 1,200,000¢ / 90,000¢ / 2 kW / 0.5 h / 0.25 h / 40 acres / `irrigation_timer` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (113–124) | source-verified |
| `needsPivot:true` scopes scale to tracked pivots | same (122), `automation-assets.ts#scaleForAsset` (125–130) | source-verified |
| Cap 20, scale from persisted acres | `automation-assets.ts#MAX_AUTOMATION_ASSETS` (49), `#scaleFor` (95–102) | source-verified |
| Status exposes condition/due/load | `operations.ts#get_automation_status` (927–969) | source-verified |

## Complete trace

Profile-derived only; no caller supplies economics. `AUTOMATION_POWER_KW` derives 2 kW from the same row (181–190). `get_automation_status` reports condition, serviceDue, wornOut and `profiles`. Invariants: `invariants-extra.ts#assertLeverageState` (319–335), called from `invariants.ts:133`, enforce cap and [0,100] condition. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and profile (`irrigation_controller`)** is **fully functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
