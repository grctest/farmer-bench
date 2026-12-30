# Gate 1 — Triggerable and reachable

**Required proof**: public infrastructure/automation/sensor/energy/Night paths reach every deferral, blockage, escape, outage, drift and failure case for each listed kind.

**Verdict**: Partially functional (source-verified).

## Public tools and availability

| Tool | Domain / phase | Handler → engine mutation |
|---|---|---|
| `register_infrastructure_asset` | operations, M/A/E | `infrastructureToolEntries` → `addInfrastructureAsset` + `installGenerator` for `generator` |
| `inspect_infrastructure_asset` | operations, M/A/E | `inspectInfrastructureAsset` (requires `context.seed`) |
| `repair_infrastructure_asset` | operations, M/A/E | `repairInfrastructureAsset` or `applyInfrastructureConstruction` |
| `get_infrastructure_status` | operations, `*` | read-only projection |
| `get_drainage_status`, `repair_tile` | operations, `*` / M/A/E | `get_drainage_status` handler; `repairTileBlowout` |
| `manage_water_ops` (actions `outlet`, `block`, `unblock`, `status`) | water, M/A/E | `setDrainageOutlet`, `setDrainageBlocked`, `waterOpsFor` |
| `protect_flood_assets` | operations, M/A/E | `protectAssetsFromFlood` (sandbagging 25,000 cents) |
| `refuel_generator` | machinery, M/A/E | fuel ledger + `power.generatorFuelL` |
| `report_grid_outage` | operations, `*` | `reportGridOutage` |
| `get_power_status` | operations, `*` | read-only |
| `buy_automation`, `service_automation`, `sell_automation`, `get_automation_status` | operations, M/A/E / `*` | `buyAutomationAsset`, `serviceAutomationAsset`, `sellAutomationAsset`, observation |
| `buy_sensor`, `get_sensors` | observe, `*` | `createInstalledSensor`, `activeSensors` |
| `recalibrate_sensor` | observe, M/A/E | `recalibrateSensor` |
| `convert_field_to_energy`, `settle_energy_contracts`, `settle_power_export`, `build_digester`, `settle_biogas_revenue`, `apply_digestate`, `retire_enterprise` | operations via `diversificationToolEntries` | diversified engine functions |

No tool is hidden behind a provider placeholder: all are live entries in `TOOL_REGISTRY` (built from `infrastructureToolEntries`, `operationsToolEntries`, `waterOpsToolEntries`, `infoEconomyToolEntries`, `diversificationToolEntries`).

## Per-kind reachability

| Kind / case | Public trigger | Night / scheduler caller | Reaches |
|---|---|---|---|
| `ditch` / `culvert` | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `manage_water_ops`, `advanceInfrastructureNight` | `runNightAutomations` (scheduler Night) | failure, block work, drainage derate, runoff stamps |
| `lane` / `field_entrance` | inspect/repair; Night failure | same | failure blocks field work via `infrastructureBlocksField` |
| `fence` / `gate` | inspect/repair; Night failure | same | failure raises theft exposure only; **does not reach escape/predation** (F1) |
| `well` / `pump` | inspect/repair; Night failure | same; `applyPumpDependentOrderExposure` | irrigation order refusal, stock water, notices |
| `generator` | `register_infrastructure_asset` (20 kW, 100 L, no auto transfer), `refuel_generator` | `advancePowerNight` | `generatorUsable`, `powerAvailable` |
| `barn` / `silo` / `grain_bin` | inspect/repair; weather/flood | `advanceInfrastructureNight` | failure write-down; storage spoil; barn capacity loss |
| `flower_cooler` | `register_infrastructure_asset`; build path | same | `flowerCoolingGate` etc. |
| Automation controls (9 kinds) | `buy_automation`, `service_automation`, `set_automation` | `runNightAutomations` → `executeAutomationAsset` → `applyAutomationEffect` | feed/milk/irrigation/drying/ventilation/egg/scraper |
| `generator_auto_transfer` | `buy_automation` | `advancePowerNight` (fuel/switch wear) | `generatorUsable` autoTransfer |
| Sensors (5 catalog entries) | `buy_sensor`, `recalibrate_sensor` | `advanceSensorDriftNight` (machinery Night) | advice, irrigation, observation noise |
| Energy sites (`solar`, `wind`) | `convert_field_to_energy` | `settleEnergyAtYearEndNight` (systems) | revenue, structure NAV, export meter |
| Digester | `build_digester`, `settle_biogas_revenue` | none (tool-only, F7) | revenue, digestate |

## Reachability gaps

- **F1**: failed `fence`/`gate` has no public path to livestock escape or predation; only theft.
- **F2**: on-farm energy/`energy shortfall` has no public path to `powerAvailable` or automation stop.
- **F3/F6**: `manage_water_ops action:block` is reachable but has no alert and no direct runoff stamp.
- **F7**: digester settlement is reachable only by an explicit tool call.
- **F8**: no energy-site maintenance path.

## Evidence

All rows are **source-verified** by reading the registry entries and engine handlers listed above. No runtime probe.
