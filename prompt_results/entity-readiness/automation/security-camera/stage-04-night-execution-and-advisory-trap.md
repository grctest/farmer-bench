# Stage 4 — Night execution and the advisory trap (`security_camera`)

**Gate: fully functional (source-verified); notice-only effect is honest.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Scheduler Night caller | `scheduler/index.ts#createSchedulerSystem` (1869–1876) | source-verified |
| Advisory-only rule no-ops | `automation.ts` (531–545) | source-verified |
| Camera notice is NO_OP | `automation.ts#NO_OP_EFFECT_CODES:58`, `automation-effects.ts` (528–538) | source-verified |

## Complete trace

At Night a `security` rule resolves the camera; missing asset → `no_execution_seam` + advisory notice (no mutation); no power/backup → `power_unavailable`; otherwise `executeAutomationAsset` runs. The effect is the honest `AUTOMATION_SECURITY_MONITORED` notice stating it changes no state and that deterrence applies only while a serviced, powered camera exists and is read by the gated theft-night path. It is in `NO_OP_EFFECT_CODES` (58), so no wear is charged — direct cause of C-F1 (stage 6). Control case (no asset/power/rule) leaves state unchanged. Evidence: source-verified; runtime not probed.

No independent finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (`security_camera`)** is **fully functional** against current source. Live symbols for this path include `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
