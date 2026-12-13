# Gate 1 - Triggerable and reachable

Public infrastructure/automation/sensor/energy/Night paths reach every deferral,
blockage, escape, outage, drift and failure case for each listed kind.

## Reachable (source-verified)

- **Infrastructure:** `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `get_drainage_status`, `repair_tile` (`tools/registry/infrastructure.ts`); Night failure in `advanceInfrastructureNight` (`infrastructure-assets.ts:3217+`) reached from `automation.ts:507`.
- **Drainage:** `setDrainageBlocked`, `setDrainageOutlet`, `controlledDrainageRetention` (`water-operations.ts`), consumed by tile drainage and agronomy.
- **Field gating:** `infrastructureBlocksField`, `infrastructureFieldGate`, `applyInfrastructureServiceDerates`, `drainageAssetServiceFactor`.
- **Runoff:** `stampDrainageRunoff`/`drainageRunoffStampsFor`.
- **Pump dependence:** `pumpDependentOrdersGate` shared by irrigation order gate, stock water and Night exposure.
- **Automation:** `buy_automation`, `service_automation`, `get_automation_status`; `runNightAutomations`, `applyAutomationEffect`, `useAutomationAsset`, `chargeAutomationAnnualMaintenance`.
- **Power/generator:** `reportGridOutage`, `advancePowerNight`, `refuel_generator`, `generatorUsable`, `lowGeneratorReserveAlert`, `POWER_LOAD_SHEDDING_MODE`.
- **Sensors:** `buy_sensor`, `get_sensors`; drift accrues nightly through `advanceSensorDriftNight`.
- **Energy sites:** `convert_field_to_energy`, `settle_energy_contracts`, `build_digester`, `settle_biogas_revenue`, `retire_enterprise`.
- **Fence/gate:** assets exist; `farm-security.ts` consumes `infrastructureKindFactor`; predation does not (F1).
- **Predation:** `manage_predation` controls, guardians, barn hygiene.

## Gap

Sensor recalibration is named but not registered (F4).

## Verdict

Every failure class has a path except paid sensor recovery.
