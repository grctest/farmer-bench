# Stage 2 — Purchase and scale gate (`security_camera`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `buy_automation` tool | `operations.ts` (853–896) | source-verified |
| Ordered gates, id, single post | `automation-assets.ts#buyAutomationAsset` (142–220) | source-verified |

## Complete trace

Gates: `UNKNOWN_PRODUCT` (149), `ALREADY_INSTALLED` (154–161), `SCALE_NOT_MET` with `minScale:0` (never true, so no scale gate), `RECORD_CAP_EXCEEDED` (165–167), `INSUFFICIENT_FUNDS` (168–170). Success mints `AUTO-ASSET-<n>` (172), posts equipment/cash once for 400,000¢ (179–195); no `installGenerator` for this kind. Failed purchase posts nothing. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 2 — Purchase and scale gate (`security_camera`)** is **fully functional** against current source. Live symbols for this path include `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
