# Stage 1 — Orientation

**Question:** does the agent see automation profiles, power status and service state before each Night?

**Evidence:** source-verified (committed contract in `lat.md/scheduler.md#Capital automation`, `lat.md/land-water.md#Farm utilities`, `lat.md/providers.md`).

## What works

- **Asset/profiles desk.** `tools/registry/operations.ts#get_automation_status` (phase `'*'`) returns `rules`, `ruleAssets` (`automation-assets.ts#automationRuleAssets`), `assetEffects` (`AUTOMATION_ASSET_EFFECTS`), `exchange` (`AUTOMATION_EXCHANGE_CAPABILITIES`), each asset with `conditionPct`, `wornOut`, `serviceDue`, `enablingTool`, the full `AUTOMATION_ASSET_PROFILES`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup` and `automationServiceObservation`. Live caller: the registered tool handler itself; `get_automation_status` is reachable in all phases.
- **Condition alerts.** `automation-assets.ts#automationAssetConditionAlerts` emits `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` with `enablingTool: 'service_automation'`; caller chain: `operations.ts#get_automation_status` and `observe-views.ts:5080` → `buildObservation` (`observe.ts:4622`) → agent observation. `lat.md/providers.md` pins `NOTICE_TOOL_BY_CODE` for these codes.
- **Power desk.** `tools/registry/operations.ts#get_power_status` (phase `'*'`) publishes `power`, `available` (`powerAvailable`), `generatorKw`/`generatorFuelL`, `autoTransfer`, switch condition, low-reserve alert, `lastNightExecutions: state.extendedSystems.lastAutomationNight`, and the outage hazard. `report_grid_outage` is phase `'*'`; `refuel_generator` is registered in `tools/registry/infrastructure.ts` (M/A/E).
- **Rules desk.** `state/automation.rules` is read by `set_automation` (M/A/E) and projected by `observe-views.ts#projectAutomationView` → `projectInfrastructureView` → `infrastructure` slice of observation, including `ruleBound` (from `boundAssetIdsForRules`), `lastRun` (applied/reason from `lastAutomationNight`), `serviceDue`, `wornOut`, `powerKw` and `ruleKind`.
- **Evening guidance.** `providers/prompt.ts:641` names `set_automation` as a Night-resolving tool; `lat.md/scheduler.md#Standing night automations` documents the same.

## What is broken / missing for an agent

- No single "readiness" block states *next night's* per-asset wear, power availability and service-due ids together; the agent must join `get_automation_status`, `get_power_status` and the observation desk. `lastNightExecutions` is per-rule/asset, not a per-asset wear tally.
- `powerAvailable` returns `true` when no `extendedSystems.power` seam exists, so a legacy/default farm has no meaningful power gate — documented default behaviour, but the agent must first create a power seam with `report_grid_outage` or `buy_automation`/`generator_auto_transfer` to exercise the gate.

## Fix

- Add `automationReadiness: { powerAvailable, loadKw, backupKw, perAssetWearNextNight, serviceDueIds }` to `observe-views.ts#projectAutomationView` (or `get_automation_status`), derived from `powerAvailable`, `automationLoadKw`, `generatorKw`, `AUTOMATION_PROFILES`/`useAutomationAsset` wear and `automationServiceObservation`. Do not add a second authority; project existing helpers.
