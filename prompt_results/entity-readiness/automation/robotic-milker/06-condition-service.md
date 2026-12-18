# Stage 6 — Condition decay and service

**Verdict: Fully functional.** Wear, wear-out, pro-rated repair, the service-due threshold and the live alerts all exist and are called from both the tools and the observation. One Low nuance: condition is binary at the milking gate, so 1% performs like 100%.

## Wear

`src/farmbench/engine/automation-assets.ts#useAutomationAsset(state, assetId)`:

- Returns `undefined` when the asset collection or the id is absent, or when `conditionPct <= 0`.
- Otherwise returns `{ asset, state }` with the asset's `conditionPct` reduced by exactly 1.

Caller: `automation.ts#executeAutomationAsset`, which calls it only when `didWork` is true, and `runNightAutomations` records each asset in the `wornAssets` set so multiple rules cannot wear the same asset twice in one Night. A no-op effect (same state object, only no-op notes) does not wear the asset.

## Service

`automation-assets.ts#serviceAutomationAsset(state, assetId, clock)`:

- `UNKNOWN_ID` for an unknown asset.
- `NO_REPAIR_NEEDED` when condition is already 100 (the tool maps it to `PRECONDITION_FAILED` and reports `conditionPct` and `annualMaintenanceCents`).
- `INSUFFICIENT_FUNDS` when cash is below the repair price.
- Otherwise restores `conditionPct: 100` and posts debit `equipment` / credit `cash` for the repair price.

The repair price is `automation-profiles.ts#automationRepairCostCents(profile, conditionPct)` = `round(annualMaintenanceCents × (100 − condition) / 100)`. For the milker that is 900,000¢ only at condition 0; at the service-due threshold of 10 it is 810,000¢. The prompt's “restores to 100 at 900,000¢” is therefore the annual-maintenance basis, not a flat repair price (source-verified correction).

`lastMaintenanceYearIndex` is deliberately not touched by service: service is a repair, not the annual billing stamp (`AutomationAssetState` doc comment).

## Service-due threshold and alerts

`AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` is used by:

- `automationServiceObservation` (`serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay`, counts);
- `automationAssetConditionAlerts` (`AUTOMATION_SERVICE_DUE` at ≤10, `AUTOMATION_ASSET_WORN_OUT` at ≤0, both with `enablingTool: 'service_automation'`);
- `get_automation_status` (per-asset flags and `conditionAlerts`);
- `observe-views.ts` (`projectAutomationView` and the observation alert fan-in);
- `service_automation` result data (`serviceDueThresholdPct`).

The prompt's note that these helpers have test-only callers is **refuted**: they are called from `operations.ts#get_automation_status`, `observe-views.ts#projectAutomationView` and the alert fan-in (`observe-views.ts` line ~5080), all live paths.

## Worn-out behaviour

`assetForRule`/`assetsForRuleKind` filter `conditionPct > 0`, so a worn-out milker cannot execute a Night rule and no longer satisfies the dairy collect gate. The Night asset pass records `no_enabled_rule` or a rule advisory rather than executing it. The condition alert names `service_automation`.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| One point of wear per executed Night, once per asset | source-verified | `automation-assets.ts#useAutomationAsset`; `automation.ts#executeAutomationAsset`, `#runNightAutomations` |
| Worn-out assets stop executing | source-verified | `automation-assets.ts#assetForRule`, `#assetsForRuleKind` |
| Repair is pro-rated from annual maintenance | source-verified | `automation-profiles.ts#automationRepairCostCents`; `automation-assets.ts#serviceAutomationAsset` |
| Threshold 10 drives alerts and status | source-verified | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `#automationServiceObservation`, `#automationAssetConditionAlerts`; `operations.ts#get_automation_status` |
| No wear on a no-op Night | source-verified | `automation-effects.ts#autoMilking`; `automation.ts#executeAutomationAsset` |

## Findings

- **RM-16 (Low)** — condition is only a binary gate at the milking path: a robot at 1% has the same collect authority and effect as one at 100%, and the only quality signal is the service-due alert. See [findings-and-fixes.md](findings-and-fixes.md#rm-16).
