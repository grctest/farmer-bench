# Verification - security camera

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 400,000c / 30,000c / 0.5 kW / 0.1 h saved / rule `security` (`src/farmbench/engine/automation-profiles.ts`).
- `applyAutomationEffect` case `security_camera` returns `AUTOMATION_SECURITY_MONITORED` and states no state change from the notice alone (`automation-effects.ts`).
- `installedSecurityCameras` counts assets with `conditionPct > 0` and `powerAvailable` (`automation-assets.ts`), imported by `src/farmbench/engine/farm-security.ts` where the theft-deterrence factor is computed.
- Shared purchase gates, wear/service, load and observation.

## Not verified

- Any runtime theft event, deterrence magnitude or economic outcome (no probe).
- Asset resale.
