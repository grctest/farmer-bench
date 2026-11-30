# Stage 11 — Failure modes and recovery (`security_camera`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Rejection | Exact source symbol | Evidence class |
| --- | --- | --- |
| SCALE_NOT_MET / CAP / FUNDS / duplicate | `automation-assets.ts#buyAutomationAsset` (154–170) | source-verified |
| UNKNOWN_PRODUCT / UNKNOWN_ID / VALIDATION_ERROR | `operations.ts` (862–863, 441–443, 379–384) | source-verified |
| no_execution_seam / power_unavailable | `automation.ts` (531–562) | source-verified |

## Complete trace

All rejections return unchanged state with specific codes; no cash/asset mint. Duplicate purchase refused (`PRECONDITION_FAILED` + `ALREADY_INSTALLED`). Failed Night executions logged with reasons. An unpowered camera is excluded from deterrence by `installedSecurityCameras`. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 11 — Failure modes and recovery (`security_camera`)** is **fully functional** against current source. Live symbols for this path include `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
