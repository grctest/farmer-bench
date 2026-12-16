# Stage 2 — Asset profiles

Question: does `AUTOMATION_ASSET_PROFILES` define each asset's effect rule and wear/maintenance cost?

## What works

- **source-verified** `AUTOMATION_ASSET_PROFILES` (automation-assets.ts, consumed at :121-137,
  :153-170, :675-690) carries each asset's scale basis, minimum scale, rule kind, labour hours
  still required and service/repair economics; `automationRepairCostCents(profile, condition)`
  prices a service by restored condition.
- **source-verified** `AUTOMATION_POWER_KW` gives each kind's load (:307,322,337), used by
  `installedAutomationLoadKw` and `automationLoadWithinBackup`.
- **source-verified** the profile table is the single authority: the Night loop reads
  `AUTOMATION_ASSET_PROFILES[asset.kind]` for labour reporting (automation.ts:775-790) and
  `serviceAutomationAsset` reads it for repair cost (automation-assets.ts:506).
- **source-verified** `AUTOMATION_ASSET_EFFECTS` (:708-720) declares `night_effect` vs
  `notice_only`, matching `applyAutomationEffect`'s branches.

## Gaps

- The profile does not declare a wear rate: `useAutomationAsset` always subtracts exactly one condition point per Night, so "wear rate" is a constant in code, not a profile field.

## Fix

- Add `wearPerNight` to the profile (default 1) and read it in `useAutomationAsset`.
