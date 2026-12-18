# Stage 4 — Service gate

**Question:** does `serviceAutomationAsset` keep an asset serviced and eligible for its effect?

**Evidence:** source-verified (contract in `lat.md/scheduler.md#Capital automation`, `lat.md/machinery-labor.md#Automation and energy entities`).

## What works

- **Live tool → engine chain.** `tools/registry/operations.ts#service_automation` (M/A/E) → `engine/automation-assets.ts#serviceAutomationAsset`. The tool refuses `NO_REPAIR_NEEDED` as `PRECONDITION_FAILED`, publishes `conditionBefore`, `conditionAfter: 100`, `serviceDueThresholdPct`, and returns `UNKNOWN_ID`/`INSUFFICIENT_FUNDS` unchanged.
- **Priced restoration.** `serviceAutomationAsset` (`:499-549`) clamps condition, refuses full assets, charges `automationRepairCostCents(profile, condition)`, posts one balanced `equipment`/`cash` ledger entry, recomputes `finance.cashCents`, and sets `conditionPct: 100`. It never touches `lastMaintenanceYearIndex`, so it is a repair, not a billing event.
- **Eligibility gate.** `automation-assets.ts#assetsForRuleKind` and `#assetForRule` filter `conditionPct > 0`; `#boundAssetIdsForRules` (caller: `runNightAutomations`) derives the bound set through `assetForRule`. A condition-0 asset is therefore excluded from both the rule loop and the asset sweep and is reported as `no_execution_seam` with an enabling advisory. `installedSecurityCameras` also requires `conditionPct > 0`, so a worn camera stops feeding `theftDeterrenceFactor` (`farm-security.ts:485`; `finance/transfers-night.ts:211`).
- **Observation.** `automationServiceObservation`, `automationAssetConditionAlerts`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT` (10) project due/worn state with `enablingTool: 'service_automation'`.

## What is broken / missing for an agent

- **Timing.** Service is a mutating tool in M/A/E only; the Night tick is non-interactive (`lat.md/simulation.md#Phase clock`), so the agent must service in the Evening before the Night it wants the asset to run. A worn-out asset found at Night cannot be revived until the next interactive phase. This is by design, but the agent must plan ahead of the condition reaching 0.
- **Wear continues for a powered notice-only camera** even though its Night effect changes no state (see `06-night-effect.md` / finding F1): the agent must keep servicing the camera purely because the notice counts as work. A serviced camera does have a real indirect value (theft deterrence), so this is a cost-allocation gap rather than a dead seam.
- **Full restoration only.** There is no partial service; the cost is exactly proportional to missing condition, so no overcharge occurs.

## Fix

- No correctness fix required for the service gate itself. If the camera wear is removed (F1), service stops being mandatory for a notice-only asset; otherwise document the camera's condition as a maintenance obligation tied to its theft-deterrence contribution, not to its Night note.
- Optionally surface `serviceDueDay` as a deadline in `observation.deadlines` (already available in `AutomationAssetServiceInfo.serviceDueDay`) so the agent sees the due date without opening the desk.
