# Stage 1 - Orientation

## What the agent can see

- `get_automation_status` (`src/farmbench/tools/registry/operations.ts:776-830`, domain `operations`, phase `*`): rules, engine asset-effect classes (`AUTOMATION_ASSET_EFFECTS`), exchange capabilities, each asset with `wornOut`, `serviceDue`, `enablingTool`, profiles, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, labour hours, `service` observation, condition alerts and the security note.
- `get_power_status` (`operations.ts:882-950`): power state, `available: powerAvailable(state)`, generator kW/fuel, auto transfer, switch condition, low-reserve alert, export quote and `lastNightExecutions` (the Night pass log).
- Observation alerts for worn-out/service-due assets (`automationAssetConditionAlerts` -> `observe-views.ts:4429`) and paused automation under an outage (`pausedAutomationAssetsForState` -> `observe-views.ts:2242`).

## What works

Before each night the agent can see the profile of each asset, its condition/service state, total load vs backup capacity, whether automation currently has power, and the previous night's execution log. That satisfies the orientation stage.

## What is missing

- `backupCapacityKw` reports raw `generatorKw` without `generatorInfrastructureFactor`, so it can overstate usable backup when the generator infrastructure has failed (F1).
- The Night execution log is overwritten each night (`lastAutomationNight`), so there is no short history to reconcile a disputed wear charge (F4 note).
