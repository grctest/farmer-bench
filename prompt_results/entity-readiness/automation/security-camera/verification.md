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

## Enhancement pass

Re-verified source-only against the current tree (no runtime probe authorised; fixed setup if runtime is ever used: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days).

Re-verified:
- Profile (`automation-profiles.ts`, `security_camera` entry): capital, maintenance and 0.5 kW derive from `AUTOMATION_ASSET_PROFILES`.
- Notice-only effect (`automation-effects.ts:588-598`) with the explicit no-state-change message.
- Deterrence seam: `installedSecurityCameras` (`automation-assets.ts:295-303`) -> `theftDeterrenceFactor` (`farm-security.ts:469-503`, `CAMERA_LOSS_SHARE` at `:63`, clamp [0.05, 1] at `:502`) -> realized loss (`finance/transfers-night.ts:179`) and status view (`operations.ts:772`).
- Wear/service and observation callers as in the original pass.

New issue NEW-01: deterrence does not require a bound rule while wear does (`automation.ts:745-783` records `no_enabled_rule` for unbound assets), so an unbound camera never wears.

Grep/read queries used: `installedSecurityCameras`, `theftDeterrenceFactor`, `CAMERA_LOSS_SHARE`, `automationAssets`, `sellAutomationAsset`.

README updated: verdict line annotated, stage 9 resale row corrected, NEW-01 added (this directory has no findings-and-fixes.md and no new files were created).

Evidence-class summary: all enhanced claims source-verified; no runtime probe; no committed artifact used.
