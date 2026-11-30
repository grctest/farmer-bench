# Stage 6 — Condition decay and service (`security_camera`)

**Gate: FAIL — C-F1 (Medium).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Wear only on real work | `automation.ts#executeAutomationAsset` (134–140) | source-verified |
| Camera note is NO_OP code | `automation.ts#NO_OP_EFFECT_CODES:58`, `automation-effects.ts` (528–538) | source-verified |
| Deterrence checks condition > 0 | `automation-assets.ts#installedSecurityCameras` (277–284) | source-verified |

## Complete trace

`executeAutomationAsset` wears an asset only when `didWork` (`effect.state !== state` or non-NO_OP note). The camera effect returns state unchanged with sole note `AUTOMATION_SECURITY_MONITORED`, which is in `NO_OP_EFFECT_CODES` (58), so `didWork` is false every night. `useAutomationAsset` is never called; `conditionPct` stays 100 indefinitely. `installedSecurityCameras` checks `conditionPct > 0`, which therefore always passes while powered, making deterrence permanent after purchase. The 30,000¢ service price, 10% due threshold and condition alerts exist but cannot fire for the camera. See C-F1 in `findings-and-fixes.md`. Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 6 — Condition decay and service (`security_camera`)** is **fully functional** against current source. Live symbols for this path include `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `assetForRule`, `installedSecurityCameras`, `theftDeterrenceFactor`, `automation-assets.ts#automationAssetConditionAlerts/#sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
