# 07 — Power and load

## Load derivation

- `AUTOMATION_ASSET_PROFILES.ventilation_controller.powerKw = 4`.
- `AUTOMATION_POWER_KW` is derived from the profiles; `installedAutomationLoadKw(state)` sums `powerKw` for assets with `conditionPct > 0`.
- `automationLoadKw = installedAutomationLoadKw`; `automationLoadWithinBackup = powerAvailable`.

## Availability gate (`power-system.ts`)

`powerAvailable(state)`:

- no `extendedSystems.power` seam → `true` (opening state has no power seam);
- `gridUp === true` → `true`;
- else `generatorUsable(state) && generatorKw * generatorInfrastructureFactor(state) >= installedAutomationLoadKw(state)`.

`generatorUsable(state)` requires `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, `generatorInfrastructureFactor > 0`, and (when automation assets exist) a healthy `generator_auto_transfer` switch (`conditionPct > 0`) or a healthy registered infrastructure generator (`conditionPct > GENERATOR_FAILED_CONDITION_PCT = 20`).

## Outage behaviour

- `report_grid_outage` (tool, phase `*`) → `reportGridOutage` sets `gridUp:false` and `outageDaysRemaining`, returning `ALREADY_OUT` while an outage is running unless `extend=true`.
- `advancePowerNight(state)` decrements the outage, burns `generatorNightFuelLitres` when the generator carries load, charges a `utilities/cash` fuel entry, wears the transfer switch, and emits `OUTAGE_FUEL_EXHAUSTED` (`enablingTool: 'refuel_generator'`) when fuel reaches 0.
- During an outage with insufficient backup, the Night rule path returns execution `applied:false, reason:'power_unavailable'` and emits one `POWER_UNAVAILABLE` notice per Night with `enablingTool: 'refuel_generator'` (and a `buy_automation` hint in the message).
- `pausedAutomationAssetsForState` publishes each serviced powered asset as `{assetId, kind, loadKw, reason:'power_unavailable'}` when `!automationLoadWithinBackup`.

## Disclosure

- `get_automation_status`: `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`, per-asset power via profiles.
- `get_power_status`: `power` seam, `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveAlert`, `lastNightExecutions`.
- `buildObservation` (`observe-views.ts`): `automation.totalLoadKw`, `loadWithinBackup`, `power.installedAutomationLoadKw`, `generatorReserveHours`, `pausedAutomation`, `criticalLoads[].powered`, and the condition/reserve alerts.
- Next-tool guidance: `report_grid_outage` is the exposed tool to simulate/declare an outage and `get_power_status` reads it; recovery tools are `refuel_generator` and `buy_automation`.

## Note on the opening scenario

The canonical opening state sets no `extendedSystems.power`, so `powerAvailable` is `true` and the 4 kW load is not gated until a power seam is created (e.g. `report_grid_outage` or a generator purchase). That is intended fail-open behaviour for a farm with no modelled grid.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| 4 kW profile load | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES`, `#AUTOMATION_POWER_KW` | source-verified |
| Load = serviced assets only | `power-system.ts#installedAutomationLoadKw` | source-verified |
| Grid/generator availability | `power-system.ts#powerAvailable` | source-verified |
| Generator usability | `power-system.ts#generatorUsable` | source-verified |
| Outage fuel/advance | `power-system.ts#advancePowerNight`, `#reportGridOutage` | source-verified |
| `power_unavailable` execution | `automation.ts#runNightAutomations` | source-verified |
| Paused automation list | `automation-assets.ts#pausedAutomationAssetsForState` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
