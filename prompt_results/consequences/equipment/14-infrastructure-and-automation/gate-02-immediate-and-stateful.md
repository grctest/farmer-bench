# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `inspect_infrastructure_asset` (`assetId`), `repair_infrastructure_asset` (`assetId`, optional `work_order_id`/`order_id`), `register_infrastructure_asset` (`kind`, `assetId`, `fieldId`), `manage_water_ops` (`action` block/unblock, `fieldId`), `buy_automation` (`assetKind`, `linkedId`), `service_automation` (`assetId`), `buy_sensor`, `recalibrate_sensor` (`sensorId`), `convert_field_to_energy` (`fieldId`, `technology`, `acres`), `report_grid_outage` (`days`, `cause`, `extend`), `refuel_generator` (`litres`). |
| Registration/availability predicate | Phase `M/A/E` for mutations; `*` for reads. `register_infrastructure_asset` refuses unknown kind/field, a full inventory and insufficient cash. `manage_water_ops` block requires tile drainage on the field. |
| Handler | `tools/registry/infrastructure.ts#infrastructureToolEntries`; `operations.ts` automation/power; `info-economy.ts#buy_sensor`; `machinery-repair.ts` `recalibrate_sensor`; `diversification.ts`; `water-operations.ts#waterOpsToolEntries`. |
| Engine mutation | `inspectInfrastructureAsset` writes `lastInspectedYearIndex/Day` and, on a failed draw, `failed`, `failedYearIndex/Day`, `conditionPct - 15`. `advanceInfrastructureNight` writes the same failure stamp from the seeded Night roll. `repairInfrastructureAsset` writes `conditionPct: 100`, clears `failed`, clears notice stamps, posts the repair ledger. `applyStructureWeatherDamage`/`applyFloodAssetExposure` write condition and `failedAssetStamp`. `useAutomationAsset` writes `conditionPct - 1`. `advanceSensorDriftNight` writes `drift` + day stamps. `reportGridOutage` writes `PowerState.gridUp=false`, `outageDaysRemaining`. `convertFieldToEnergy` writes `field.energyUse`, a structure, an `EnergySite` and an `accounts_payable` decommission entry. |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem` -> `automation.ts#runNightAutomations`; `machinery-system.ts` -> `advanceSensorDriftNight`; `events.ts` -> storm/flood/grid outage; `labor-system.ts` -> predation/water ops. |
| Persisted state | `InfrastructureAssetState` fields listed above; `FieldDrainage.outletBlocked` through `tile-drainage.ts#setOutletBlocked`; `AutomationAssetState.conditionPct`; `SensorState.drift`; `PowerState`; `DiversifiedEnterprisesState.energySites` + structure + payable. |
| Observation/alert | The tool result returns the mutated asset (`asset`, `failed`), and `get_infrastructure_status` re-reads `overdueDays`, `serviceFactor`, `serviceAvailable`; drift emits `SENSOR_DRIFT_DUE`; outage emits `OUTAGE_FUEL_EXHAUSTED` when fuel empties and `STORM_GRID_OUTAGE`. |
| Recovery action | `repair_infrastructure_asset` (cash or completed construct order), `repair_tile`, `manage_water_ops` unblock, `service_automation`, `recalibrate_sensor`, `refuel_generator`. |
| Buyer/disposal gate | `sell_structure` refuses in-use/liened structures; `sell_automation` prices condition; `retire_enterprise` discharges decommission. |
| Ledger/NAV settlement | Inspection itself posts nothing; repair debits `repairs` and credits `cash` (`repairInfrastructureAsset`). Night failure posts no cash until repair, but NAV falls through `infrastructureAssetNavValueCents` (condition and failed write-down). |
| Exact source symbol | `infrastructure-assets.ts#inspectInfrastructureAsset`, `#repairInfrastructureAsset`, `#failedAssetStamp`; `tile-drainage.ts#setOutletBlocked`; `sensor-irrigation.ts#advanceSensorDriftNight`; `power-system.ts#reportGridOutage`. |
| Evidence class | source-verified |

## First-effect notes

- A failed inspection is not a notice-only event: condition drops by 15 and the `failed` flag is persisted, which immediately derates field drainage/access and blocks work orders on that field.
- The Night failure roll is skipped for an asset already inspected that crop year and for an already-failed asset, so each asset can fail at most once per episode; the stamp is cleared only by a repair (`withoutNoticeStamps`/`repairInfrastructureAsset`).
- `manage_water_ops` block reaches state through `tile-drainage.ts#setOutletBlocked` (the tool validates with `setDrainageBlocked` then writes the seam at `water-operations.ts` line 325), lowering the effective drainage coefficient to 25% of design.
- Power outage is persisted before rule evaluation: `advancePowerNight` runs after rules so every reported outage night is seen as down, then burns generator fuel on the night actually carried.

## Verdict

**PASS.** Every audited failure/deferral first changes persisted asset, field, power, sensor, automation or liability state (source-verified). Livestock *safety* from a failed enclosure is the exception, carried to Gate 4/8 as F-14-07.
