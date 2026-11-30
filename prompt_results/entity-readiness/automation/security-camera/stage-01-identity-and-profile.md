# Stage 1 — Identity and profile (`security_camera`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Kind published once | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` (line 22) | source-verified |
| 400,000¢ / 30,000¢ / 0.5 kW / 0.1 h saved / 0 h still required / 0 acres / `security` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (161–171) | source-verified |
| Cap 20; status exposes condition/due/load | `automation-assets.ts#MAX_AUTOMATION_ASSETS` (49), `operations.ts#get_automation_status` (927–969) | source-verified |

## Complete trace

Single kind entry; profile is `scaleBasis:'acres'`, `minScale:0`, `ruleKind:'security'`, `powerKw:0.5`, `hoursSavedPerDay:0.1`, `labourHoursStillRequiredPerDay:0`. `get_automation_status` additionally exposes `security.camerasPowered` and `theftDeterrenceFactor` (961–965). Invariants: `invariants-extra.ts#assertLeverageState` (319–335). Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and profile (`security_camera`)** is **fully functional** against current source. Live symbols for this path include `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
