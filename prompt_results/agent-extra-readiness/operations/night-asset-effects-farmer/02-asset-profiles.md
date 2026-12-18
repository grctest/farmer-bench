# Stage 2 — Asset profiles

**Question:** does `AUTOMATION_ASSET_PROFILES` define each asset's effect rule and wear/maintenance cost?

**Evidence:** source-verified (contract in `lat.md/scheduler.md#Capital automation` and `lat.md/machinery-labor.md#Automation and energy entities`).

## What works

- **Single authority.** `engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` defines all nine kinds with `capitalCents`, `annualMaintenanceCents`, `powerKw`, `hoursSavedPerDay`, `labourHoursStillRequiredPerDay`, `minScale`/`scaleBasis`, optional `targetSpeciesIds`/`needsPivot`, `ruleKind`, and generator `generationKw`/`fuelReserveL`. `engine/automation-assets.ts` re-exports the table, the kinds, the type and `AutomationAssetProfile` (lines 27-33), so the prompt's `automation-assets.ts#AUTOMATION_ASSET_PROFILES` reference resolves to this same table.
- **Live consumers.**
  - `automation-assets.ts#buyAutomationAsset` (caller: `operations.ts#buy_automation`) gates on `scaleForAsset`/`minScale`, cash and duplicates, posts capital to `equipment`/`cash`, and installs generator capacity via `power-system.ts#installGenerator`.
  - `automation-assets.ts#serviceAutomationAsset` (caller: `operations.ts#service_automation`) prices restoration through `automationRepairCostCents(profile, condition)`.
  - `automation-assets.ts#automationLabourHoursForState` and `#chargeAutomationAnnualMaintenance` (callers: `automation.ts#chargeAutomationLabourNight` and `#runNightAutomations`) derive labour and annual fee from the profiles.
  - `power-system.ts#installedAutomationLoadKw` derives load from `AUTOMATION_POWER_KW` (itself derived from the profiles) — no second literal table.
  - `automation.ts#runNightAutomations` reads `AUTOMATION_ASSET_PROFILES[asset.kind]` for the labour-hours reason in the execution log.
- **Effect class.** `automation-assets.ts#AUTOMATION_ASSET_EFFECTS` marks seven kinds `night_effect` and `security_camera`/`generator_auto_transfer` `notice_only`, matching the branches of `applyAutomationEffect`; projected by `get_automation_status`.
- **Rule kinds.** `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` is the closed set validated by `set_automation`, the Night loop and invariants.

## What is broken / missing for an agent

- **No wear-rate field.** `AutomationAssetProfile` has no `wearPerNight`; `useAutomationAsset` hardcodes `conditionPct - 1`. The "wear/maintenance cost" part of the stage is therefore only half-declarative: maintenance is a profile field, wear is a code constant.

## Fix

- Add `readonly wearPerNight: number` to `AutomationAssetProfile` with value `1` on all rows (0 if notice-only kinds are to be exempt), and change `useAutomationAsset` to subtract `AUTOMATION_ASSET_PROFILES[asset.kind].wearPerNight` (fallback `1` for legacy state). Keep `AUTOMATION_ASSET_EFFECTS` as the effect-class authority.
