# Stage 7 — Power and load (`security_camera`)

**Gate: fully functional (source-verified), with shared schema gap A-F1.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| 0.5 kW from profile | `automation-profiles.ts:165` → `automation-assets.ts#automationLoadKw` (259–267) | source-verified |
| Power gate on deterrence | `automation-assets.ts#installedSecurityCameras` (281–282), `power-system.ts#powerAvailable` (155–164) | source-verified |

## Complete trace

Night loops gate on `powerAvailable && automationLoadWithinBackup` (`automation.ts:547, 601`); the camera's 0.5 kW counts toward `automationLoadKw`. `installedSecurityCameras` requires both `conditionPct > 0` and `powerAvailable`, so an unpowered camera does not reduce theft loss. `get_power_status` exposes load/reserve/`lowReserveAlert` (live callers `operations.ts:1039`, `observe-views.ts:2656`). **A-F1 [Low]:** handler reads `generatedKwh` (`operations.ts:1009`) but generated closed schema omits it. See `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 7 — Power and load (`security_camera`)** is **fully functional** against current source. Live symbols for this path include `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
