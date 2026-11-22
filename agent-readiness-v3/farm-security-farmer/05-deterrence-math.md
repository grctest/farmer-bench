# Stage 5 — Deterrence math

## Intended behavior

Cameras, controls and patrol recency combine into one theft multiplier. `lat.md/land-water.md#Farm security` states that `theftDeterrenceFactor` combines serviced cameras from `installedSecurityCameras` with controls and patrol recency; `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:324-355` multiplies them, floors at `0.05` and caps at `1`.

## What works now

- The formula is live and multiplicative, not cosmetic. Probe values:
  - no controls/cameras: factor `1`
  - lighting (`0.8`) + alarm (`0.72`) + lock (`0.88`) + GPS (`0.78`): `0.395`
  - same plus a fresh patrol: `0.356`
  - camera alone: `0.25` (`CAMERA_LOSS_SHARE`)
  - lock + patrol: `0.792`, decaying to `0.88` after eight days
  - camera during `report_grid_outage {days: 5}`: factor returned to `1` because `installedSecurityCameras` requires `powerAvailable(state)` (`src/farmbench/engine/automation-assets.ts#installedSecurityCameras:306-314`).
- Power gating is correct for both cameras and `powerRequired` controls (`lighting`, `alarm`): `src/farmbench/engine/farm-security.ts:343` skips a control when `powerAvailable(state)` is false, and `src/farmbench/engine/power-system.ts#powerAvailable:29-36` treats absent power state as supplied (legacy behavior) and an outage as down unless a generator with fuel and auto-transfer exists.
- Control persistence and condition are genuinely evaluated: a control is skipped if `elapsed > persistenceDays` or `conditionPct <= 0` (`src/farmbench/engine/farm-security.ts:329-342`).

## What is broken or missing now

- Camera condition decays one point per Night through the continuous-asset loop in `src/farmbench/engine/automation.ts:200-220` (`useAutomationAsset`, `src/farmbench/engine/automation-assets.ts#useAutomationAsset:281-304`). Probe: condition `92` after eight days. At roughly 100 nights the camera reaches `0`, `installedSecurityCameras` returns `0`, and the factor silently jumps from `0.25` back to `1` unless the agent calls `service_automation` (`src/farmbench/engine/automation-assets.ts#serviceAutomationAsset:332-374`). No alert or notice warns of the impending lapse (FS-06).
- The factor is whole-farm; no control or camera is associated with a theft target, so coverage numbers are global multipliers rather than site coverage (FS-04).
- The factor is computed correctly but applied to only a small slice of realized theft loss (see [Stage 6](06-losses.md), FS-03).
- There is no exposure of the factor's component breakdown: `get_security_status` returns the final number only (FS-05), so an agent cannot attribute a drop to a control, a camera, power loss or patrol recency.

Fix targets are in [findings-and-fixes.md](findings-and-fixes.md), FS-03 through FS-06.
