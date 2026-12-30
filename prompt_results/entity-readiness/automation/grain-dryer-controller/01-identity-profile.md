# Stage 01 — Identity and profile

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `grain_dryer_controller` is a published asset kind | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` | source-verified |
| Profile = label `Grain dryer controller`, 900,000¢ capital, 70,000¢/yr maintenance, 8 kW, 0.5 h/day saved, 0.25 h/day still required, minScale 60, scaleBasis `acres`, ruleKind `overnight_work_continuation` | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES['grain_dryer_controller']` | source-verified |
| Power table is derived from the profile, never a second literal | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_POWER_KW` | source-verified |
| Asset cap = 20 | `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS` | source-verified |
| Scale is read from persisted head/acres, with species/pivot filters | `src/farmbench/engine/automation-assets.ts#scaleFor` and `#scaleForAsset` | source-verified |
| Status read publishes condition, service due, load, rules, profiles, alerts | `src/farmbench/tools/registry/operations.ts` (tool `get_automation_status`, order 78, phase `*`) | source-verified |
| Persisted state stays bounded/valid | `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (cap, condition 0..100, install year/day, maintenance stamp) | source-verified |

## Complete trace

- Public tool: `get_automation_status`, domain `operations`, phase `*`, read-only.
  Handler returns `rules`, `ruleAssets` (`automationRuleAssets`), `assetEffects`
  (`AUTOMATION_ASSET_EFFECTS`), `exchange` (`AUTOMATION_EXCHANGE_CAPABILITIES`),
  `assets[]` with `wornOut`/`serviceDue`/`enablingTool`, `profiles`,
  `totalLoadKw` (`automationLoadKw`), `backupCapacityKw`, `loadWithinBackup`,
  `backupCoversLoad`, `labour` (`automationLabourHoursForState`), `service`
  (`automationServiceObservation`), `conditionAlerts`
  (`automationAssetConditionAlerts`), and `security`.
- Availability: no `prerequisite`, no `available` predicate, admitted by
  `isAgentAdmitted` in `src/farmbench/tools/registry.ts#availableToolsForState`.
- Persisted asset record: `AutomationAssetState` in
  `src/farmbench/engine/automation-assets.ts` (id, kind, linkedId,
  installedYearIndex/Day, conditionPct, lastMaintenanceYearIndex).
- Every number in the tool output is read from `AUTOMATION_ASSET_PROFILES`; no
  caller-supplied cost, power, maintenance or labour value is read by
  `buy_automation` or `get_automation_status`.

## Notes

- For the chosen opening scenario (one 40-acre field), `scaleForAsset(..., 'grain_dryer_controller')`
  is 40 < 60, so the opening farm is correctly refused at the scale gate until
  acreage is added (see stage 02).
- No per-night drying rate or per-point fee is exposed as an asset profile
  number; the profile is capital/labour/power/scale only.
