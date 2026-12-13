# Stage 5 - Effect on persisted state

**Verdict: Partially functional.** The Night effect is honestly notice-only; the real deterrence seam is live but does not track rule binding or wear when unbound (SC-M6).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Branch dispatches | Pass | source-verified | `automation-effects.ts#applyAutomationEffect` (801-847), camera case 822-832 |
| Night effect notice-only | Pass | source-verified | returns the same `state` with one note (822-832); `AUTOMATION_ASSET_EFFECTS.security_camera = 'notice_only'` (`automation-assets.ts:745`) |
| Honest labelling | Pass | source-verified | `get_automation_status` `assetEffects` (798) and security note (820-825); `get_power_status` note (`operations.ts:940`) |
| Real indirect seam | Pass | source-verified | `farm-security.ts#theftDeterrenceFactor` (469-509) starts at 0.25 with a camera (473), multiplies control coverage by condition (476-488), fresh patrol x0.9 (489-497), `theftExposureFactor`, clamps to 0.05..1 (500-508) |
| Deterrence gate | Pass | source-verified | `automation-assets.ts#installedSecurityCameras` (333-340): kind camera, `conditionPct > 0`, `powerAvailable(state)` |
| Applied to realized loss | Pass | source-verified | `src/farmbench/engine/finance/transfers-night.ts:211` `lossBySeverity * theftDeterrenceFactor(next)` |
| Persisted delta consumed | Pass | source-verified | theft-night loss settlement reads the factor each Night |
| Wear tied to use | **Partial** | source-verified | condition decays only when a `security` rule executes the camera (`automation.ts:188-222`); the deterrence read does not require a rule, so an unbound camera never wears |

## SC-M6 detail

C-F1 was reported resolved because `useAutomationAsset` is live. In current source that is true only for a camera bound to an executing rule. `installedSecurityCameras` (333-340) checks `conditionPct > 0` but nothing decrements condition unless the rule layer runs the asset, so an unbound camera deters at full share indefinitely and never needs service. With a bound rule it wears on powered Nights.

## Fix

`src/farmbench/engine/automation-assets.ts#installedSecurityCameras` (or the theft-night caller): derive the camera contribution from an asset that is both serviced and bound (or apply wear from the deterrence read itself in `farm-security.ts#theftDeterrenceFactor`). Keep the power gate.

- Positive regression: an unbound camera contributes nothing (or wears when it deters); a bound, powered camera still yields 0.25.
- Negative regression: a powered camera at condition 0 contributes nothing; a serviced one restores 0.25.

## Low item

**SC-L6 (Low):** `installedSecurityCameras(state) > 0` saturates the 0.25 share at one camera; a second camera adds no deterrence. Document that one camera is the whole share, or scale with count.
