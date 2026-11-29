# Stage 5 — Effect on persisted state (`security_camera`)

**Gate: pass — honest notice-only plus live indirect deterrence seam.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Camera branch notice-only | `automation-effects.ts#applyAutomationEffect` (528–538) | source-verified |
| `installedSecurityCameras` gate | `automation-assets.ts#installedSecurityCameras` (277–284) | source-verified |
| `CAMERA_LOSS_SHARE = 0.25` → `theftDeterrenceFactor` | `farm-security.ts` (63, 463–467) | source-verified |
| Clamp [0.05,1] and theft-night consumer | `farm-security.ts` (463–467), `finance/transfers-night.ts:173`, `operations.ts:963` | source-verified |

## Complete trace

The Night effect returns state unchanged with `AUTOMATION_SECURITY_MONITORED`, explicitly noting deterrence applies only while a serviced, powered camera exists. The real value is indirect: `installedSecurityCameras` counts cameras with `conditionPct > 0 && powerAvailable`; `theftDeterrenceFactor` uses `CAMERA_LOSS_SHARE = 0.25` when any camera qualifies, multiplies with other controls and a fresh patrol, and clamps to [0.05, 1]. The factor is consumed by the gated theft-night path (`finance/transfers-night.ts:173`) and disclosed by `get_automation_status` (`operations.ts:963`). Treating the notice as the whole loop would miss the point; this seam is live. Evidence: source-verified; runtime not probed.

No finding for this stage.
