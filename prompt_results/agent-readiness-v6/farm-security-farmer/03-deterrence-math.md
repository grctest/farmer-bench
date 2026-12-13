# Stage 5 - Deterrence math

Source-only: no probe. Claims **source-verified**.

Authority: `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor(state, siteId?)`.

| Ingredient | Source | Applied how |
| --- | --- | --- |
| Serviced/powered cameras | `src/farmbench/engine/automation-assets.ts#installedSecurityCameras` (kind `security_camera`, conditionPct > 0, `powerAvailable`) | Starts factor at `CAMERA_LOSS_SHARE` 0.25 when at least one exists, else 1. |
| Control condition and persistence | loop over `security.controls` | Skips if elapsed outside `[0, persistenceDays]`, condition <= 0, or power-required control without power; otherwise multiplies `1 - coverage * conditionPct/100`. Each control once. |
| Power availability | `src/farmbench/engine/power-system.ts#powerAvailable` | Read for cameras and for each powered control. |
| Patrol recency | `patrols[siteId]` when `siteId` given, else `lastPatrolYearIndex/Day` | x0.9 when 0..7 days old. |
| Exposure uplift | `theftExposureFactor` from failed fence/gate assets | Multiplied, capped at 2x before the final clamp. |
| Floor / ceiling | `Math.max(0.05, Math.min(1, ...))` | Floor 0.05, ceiling 1. |

Worked arithmetic (source-derived): four controls at one site at 100% condition give `0.8 x 0.72 x 0.88 x 0.78 = 0.395`; with a fresh patrol `0.356`; with a camera `0.089`; clamped at the 0.05 floor only after more duplicates. Twelve controls across three sites plus camera and patrol reach the floor.

Outage behaviour: powered controls drop out of the factor while `powerAvailable` is false (no explicit notice), and the camera share disappears - the factor can jump toward 1 mid-outage exactly when theft exposure rises. The status view shows `powered: false` per control, so it is observable, but there is no alert.

Exactly-once: each control appears once in the loop and the camera share is applied once - no double counting was found in this function.

Stage 5 verdict: **fully functional** mathematically, with two behavioural gaps: site scoping is only honoured on reads, not settlement (FS-4), and power loss has no alert (folded into FS-4/FS-8).
