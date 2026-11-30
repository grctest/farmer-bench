# Stage 8 — Interaction with the enterprise it serves (`security_camera`)

**Gate: pass (with C-F1 caveat).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Deterrence needs power+condition | `automation-assets.ts#installedSecurityCameras` (277–284) | source-verified |
| Control Night no-op | `automation.ts#runNightAutomations` (384–391, 627–641) | source-verified |
| Theft-night consumer | `finance/transfers-night.ts:173` | source-verified |

## Complete trace

Control case (no asset/power/rule) leaves state unchanged. Named downstream comparisons (feeder `inventory −kg`→`feedReserveKg +kg`, milker `missedMilkings:0`/`lastMilkDay`) confirm the real-persisted-delta pattern; the camera acts through `theftDeterrenceFactor` on realized theft loss (`finance/transfers-night.ts:173`), an indirect but live seam. A failed/unpowered camera emits a specific reason with an enabling tool and is excluded from `installedSecurityCameras`. C-F1 means the camera cannot fail via wear, weakening the condition half of the gate. Evidence: source-verified; runtime not probed.

No independent finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 8 — Interaction with the enterprise it serves (`security_camera`)** is **fully functional** against current source. Live symbols for this path include `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
