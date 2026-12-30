# 06 — Condition decay and service

## Wear

- `automation-assets.ts#useAutomationAsset(state, assetId)`:
  - returns `undefined` when the asset is missing **or** `conditionPct <= 0`;
  - otherwise returns a new state where that asset's `conditionPct` is decremented by 1.
- Called from `automation.ts#executeAutomationAsset` only when `didWork` is true; the Night loop tracks executed asset ids so the asset loses at most 1 point per Night even if several rules use it.
- `installedAutomationLoadKw` ignores assets with `conditionPct <= 0`, and `assetsForRuleKind`/`assetForRule` filter `conditionPct > 0`, so a worn-out controller stops executing and stops drawing load.

## Service

- `automation-assets.ts#serviceAutomationAsset(state, assetId, clock)`:
  - `UNKNOWN_ID` if not found;
  - `NO_REPAIR_NEEDED` if `conditionPct >= 100`;
  - `costCents = automationRepairCostCents(profile, condition)` = `round(annualMaintenanceCents * (100 - condition) / 100)`;
  - `INSUFFICIENT_FUNDS` if cash below cost;
  - posts `debit equipment / credit cash` for `costCents` and sets `conditionPct: 100`.
- For `ventilation_controller` (`annualMaintenanceCents = 120_000`): full restore from 0% costs 120,000¢; from 90% costs 12,000¢; from 95% costs 6,000¢.
- `service_automation` tool (`operations.ts`) maps `NO_REPAIR_NEEDED` to `PRECONDITION_FAILED` with `reason`.

## Due-service alert

- `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10`.
- `automationServiceObservation(state)` computes per asset: `serviceDue = conditionPct <= 10`, `wornOut = conditionPct <= 0`, `serviceCostCents`, `enablingTool: 'service_automation'`, `serviceDueDay = day + max(0, conditionPct - 10)`.
- `automationAssetConditionAlerts(state)` emits `AUTOMATION_SERVICE_DUE` (or `AUTOMATION_ASSET_WORN_OUT` at 0%) with `enablingTool: 'service_automation'` and a cost message.
- Both are consumed by `buildObservation` (`observe-views.ts`) and `get_automation_status`; they are not test-only (see `verification.md` §3).

## Worn-out stops execution

When condition reaches 0:
- `assetsForRuleKind` excludes it → `assetForRule` returns `undefined`;
- the Night rule emits `no_execution_seam` plus an `AUTOMATION_RULE_ADVISORY` notice that specifically says the matching asset is worn out and to call `service_automation`;
- `installedAutomationLoadKw` treats the asset as 0 kW.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| −1 condition per executed Night, undefined at 0 | `automation-assets.ts#useAutomationAsset` | source-verified |
| Wear once per asset per Night | `automation.ts#executeAutomationAsset` + `wornAssets` | source-verified |
| Full restore = annual maintenance | `automation-profiles.ts#automationRepairCostCents` | source-verified |
| 120,000¢ service for ventilation at 0% | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | source-verified |
| Due condition = 10 | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` | source-verified |
| Alerts have live callers | `observe-views.ts` alert fan-in, `get_automation_status` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
