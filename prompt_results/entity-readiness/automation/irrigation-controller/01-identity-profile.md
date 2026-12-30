# Stage 1 — Identity and profile

**Stage result: Functional (source-verified).** The `irrigation_controller` asset is a single bounded profile row with the published numbers, reachable through the operations domain, and its status read derives condition, service and load from persisted state.

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| Kind is registered in `AUTOMATION_ASSET_KINDS` | source-verified | `src/farmbench/engine/automation-profiles.ts:6-18` (`irrigation_controller` row) | Pass |
| Profile numbers: 1,200,000¢ capital, 90,000¢/yr maintenance, 2 kW, 0.5 h/day saved, 0.25 h/day still required, 40-acre min, acres, needsPivot, rule `irrigation_timer` | source-verified | `src/farmbench/engine/automation-profiles.ts:106-118` | Pass — every number matches exactly |
| `MAX_AUTOMATION_ASSETS = 20` | source-verified | `src/farmbench/engine/automation-assets.ts:63` | Pass |
| `AUTOMATION_POWER_KW` is derived from the profile (no second literal table) | source-verified | `src/farmbench/engine/automation-profiles.ts:175-196` | Pass |
| `scaleFor` sums persisted head/acres (`state.livestock` / `state.fields`) | source-verified | `src/farmbench/engine/automation-assets.ts:83-119` | Pass |
| `scaleForAsset` narrows acres to fields with a tracked pivot (`pivotUniformityPct !== undefined`) and honours `linkedId` | source-verified | `src/farmbench/engine/automation-assets.ts:121-147` | Pass mechanically; hidden-state defect IC-01 |
| `get_automation_status` exposes asset condition, service due, enabling tool, load and backup | source-verified | `src/farmbench/tools/registry/operations.ts:940-990` | Pass; last execution missing (IC-05) |
| Exactly one registry entry, provider-visible, phase `*` | source-verified | `src/farmbench/tools/registry/operations.ts:940-943`; `src/farmbench/tools/registry.ts:1000-1007` | Pass |
| No caller-supplied profile numbers | source-verified | `buy_automation` handler reads only `assetKind`/`kind` and `linkedId` (`operations.ts:771-786`) | Pass |

## Trace

- **Tool:** `get_automation_status` (domain `operations`, phase `*`, order 78) — `src/farmbench/tools/registry/operations.ts:940-990`. Registry assembly via `operationsToolEntries` in `src/farmbench/tools/registry.ts:180`; provider admission `isAgentAdmitted` (`registry.ts:1000-1007`).
- **Schema:** generated closed fallback with `action` only (`input-schema-fallbacks.json#tools.get_automation_status`); handler ignores args.
- **Handler:** returns `rules`, `ruleAssets` (`automationRuleAssets()`), `assetEffects` (`AUTOMATION_ASSET_EFFECTS`), `exchange`, mapped `assets` with `conditionPct`, `wornOut`, `serviceDue`, `enablingTool: service_automation`, `totalLoadKw` (`automationLoadKw`), `backupCapacityKw`, `loadWithinBackup` (`automationLoadWithinBackup`), `backupCoversLoad`, `labour` (`automationLabourHoursForState`), `service` (`automationServiceObservation`), `conditionAlerts` (`automationAssetConditionAlerts`).
- **Engine state:** `state.extendedSystems.automationAssets.assets` (defined in `automation-assets.ts:29-48`).
- **Observe:** `projectAutomationView` (`src/farmbench/engine/observe-views.ts:3866-3970`) repeats the same helpers for `observation.infrastructure.automation`.
- **NAV:** `automationCapitalCents` (`scoring.ts:376-386`) values the asset at `capitalCents * conditionPct / 100` in the `automation` bucket.
- **Invariants:** `assertLeverageState` (`state/invariants-extra.ts:393-424`) caps the list at 20 and bounds condition/date fields.

## Findings

- **IC-01 (High):** the "tracked pivot" predicate uses `pivotUniformityPct !== undefined`; the opening state never sets it, so the 40-acre minimum is computed as 0 until `inspect_pivot` (or `servicePivot`) records a reading.
- **IC-05 (Medium):** `get_automation_status` does not publish `lastAutomationNight`; the status read cannot show last execution.
- **IC-06 (Low):** no required-argument alternatives for the automation mutation tools.

## Regression scenarios

- **Positive:** a farm state with `fields: [{ id: 'F-001', acres: 40, pivotUniformityPct: 95 }]` reports `currentScale: 40` from `scaleForAsset(...,'irrigation_controller')` and can buy the asset.
- **Negative:** a dryland state with no pivot marker and no `pivotUniformityPct` reports `currentScale: 0` and refuses with `SCALE_NOT_MET` without touching cash or the ledger.
