# 01 — Identity and profile

## Verdict

**Fully functional** (identity/profile layer). All numbers are profile-derived, loaded by kind, and exposed by the read tool.

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| `egg_collector` is a published asset kind | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` | `'egg_collector'` present | source-verified |
| Profile row | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.egg_collector` | capital 3,200,000¢, maintenance 200,000¢/yr, power 2 kW, saved 1.25 h/day, still required 0.5 h/day, minScale 200, basis `head`, `targetSpeciesIds: ['layer']`, rule `overnight_work_continuation` | source-verified |
| Asset cap | `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS` | `20`; enforced in `buyAutomationAsset` and `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` | source-verified |
| Scale is state-derived | `src/farmbench/engine/automation-assets.ts#scaleFor`, `#scaleForAsset` | sums persisted `state.livestock[].head` (filtered to `layer` for this kind) / `state.fields[].acres`; no caller value | source-verified |
| Status tool content | `src/farmbench/tools/registry/operations.ts` (`get_automation_status`, order 78, phase `*`) | returns `assets` (conditionPct, wornOut, serviceDue, enablingTool), `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`, `labour`, `service`, `conditionAlerts`, `ruleAssets`, `assetEffects`, `exchange` | source-verified |
| No second literal power table | `src/farmbench/engine/power-system.ts` re-exports `AUTOMATION_POWER_KW` derived from the profile; `installedAutomationLoadKw` reads it | single authority | source-verified |

## Trace

- **Public tool/action:** `get_automation_status` (read-only, `action: get_automation_status`, phase `*`).
- **Schema:** generator schema `["action"]` (closed); `exportToolSchemas` exports it via `providerVisibleTools`.
- **Handler:** `operations.ts` order 78 invoke.
- **Persisted state:** `extendedSystems.automationAssets.assets[]`, `state.automation.rules[]`, `extendedSystems.power`.
- **Observation/alert:** `src/farmbench/engine/observe-views.ts#projectAutomationView` mirrors the same helpers inside `buildObservation`.
- **Exact symbols:** `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `AUTOMATION_POWER_KW`, `MAX_AUTOMATION_ASSETS`, `scaleFor`, `scaleForAsset`.
- **Evidence class:** source-verified.

## Notes

- The profile is the sole owner of every number; `buy_automation` echoes the same row, and `get_automation_status` returns the whole table. No handler reads a caller-supplied capital/maintenance/power/minScale value.

