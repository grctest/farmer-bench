# Stage 1 — Identity and profile (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Kind is published once | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` (line 17) | source-verified |
| 1,800,000¢ / 120,000¢ / 4 kW / 0.75 h / 0.25 h / 40 head / `frost_heater` | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (lines 102–112) | source-verified |
| Cap = 20 assets | `automation-assets.ts#MAX_AUTOMATION_ASSETS` (line 49) | source-verified |
| Scale counted from persisted head/acres | `automation-assets.ts#scaleFor` / `#scaleForAsset` (73–133) | source-verified |
| Status exposes condition, service due, load | `operations.ts#get_automation_status` (927–969) | source-verified |

## Complete trace

- **Exposed:** single `AUTOMATION_ASSET_KINDS` entry; `AUTOMATION_ASSET_PROFILES.ventilation_controller` is `scaleBasis:'head'`, `minScale:40`, `ruleKind:'frost_heater'`, `powerKw:4`, `hoursSavedPerDay:0.75`, `labourHoursStillRequiredPerDay:0.25`. Re-exported from `automation-assets.ts` (18–24). `AUTOMATION_POWER_KW` is derived from the same rows (lines 181–190), so no mirrored literal.
- **Reachable:** `isAutomationAssetKind` (line 59) gates the tool; `get_automation_status` is phase `'*'`, domain operations, and reports every installed asset plus `profiles`, `totalLoadKw`, `service` and `conditionAlerts` (lines 941–960).
- **Effective:** every figure the agent reads comes from the profile; no caller supplies capital, maintenance, kW or scale. `automationLabourHoursForState` (345–373) derives saved/still-required hours from the profile.
- **Observable:** `serviceDue` / `wornOut` / `enablingTool` per asset (lines 943–946).
- **Invariants:** `invariants-extra.ts#assertLeverageState` (319–335), called by `invariants.ts#assertStateInvariants` (line 133), enforces cap ≤ 20 and condition in [0,100].
- **Evidence:** source-verified. No runtime probe.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity and profile (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
