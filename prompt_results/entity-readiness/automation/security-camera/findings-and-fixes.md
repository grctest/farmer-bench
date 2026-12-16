# Findings and fixes - security camera (security_camera)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| SC-UNBOUND-SHARE | Medium | Historical, not re-verified | An unbound camera contributes deterrence without wearing |
| SC-NO-STACK | Low | Historical, not re-verified | A second camera adds nothing to the deterrence share |

## SC-UNBOUND-SHARE - An unbound camera contributes deterrence without wearing

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The 0.25 camera share in `theftDeterrenceFactor` counts a powered camera even when no rule is bound, but wear happens only on executed Nights, so an unbound camera deters forever for free.

**Evidence.** Prompt note records this remaining caveat; the factor is `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` and wear `src/farmbench/engine/automation-assets.ts#useAutomationAsset`. Not re-probed.

**Fix.** `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`

**Regression scenarios.**

- Positive: Only cameras that executed a bound rule this Night feed the share, and an unbound one shows zero contribution with the binding tool named.
- Negative: A bound, powered camera still reduces realized theft loss.

## SC-NO-STACK - A second camera adds nothing to the deterrence share

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** `CAMERA_LOSS_SHARE` is a fixed 0.25 regardless of camera count, so buying a second camera cannot reduce loss further even though it costs capital and maintenance.

**Evidence.** Source-verified in `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` (single camera share). Not re-probed.

**Fix.** `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`

**Regression scenarios.**

- Positive: A second serviced camera raises the share within a published cap, or the purchase is refused as redundant with a specific code.
- Negative: One camera's share is unchanged.

Back to the [pack index](README.md).
