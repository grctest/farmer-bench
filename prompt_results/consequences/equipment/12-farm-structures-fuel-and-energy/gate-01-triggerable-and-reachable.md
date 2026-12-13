# Gate 1 - Triggerable and reachable

Public structure/incident/fuel/power/Night paths reach every decay, storm,
flood, leak, contamination, outage and repair-delay case.

## Reachable (source-verified)

- Opening structures from `scenario.ts#STRUCTURES` (barn, machine shed, hopper
  bin, fuel tank, water system, perimeter fence) persisted as `StructureState`.
- `applyStructureWeatherDamage` from the event system (`events.ts:1192`),
  `protectAssetsFromFlood`, `applyFloodAssetExposure` (`:1220`).
- Structure wear every 30th day (`finance-night.ts#structuresWearNight`).
- `repair_structure` (`machinery-repair.ts#repairStructureToolEntries`) and
  `build_structure`/`sell_structure` (`structures.ts#structuresToolEntries`).
- Fuel: `scheduleFuelDelivery`, `refuel`, yard tank, `dieselQuoteCentsPerL`,
  `fuelLotExitGate`, `stampMachineFuelQuality`, Night tank leak
  (`fuelTankLeakLitres` -> `applyFuelTankLeakReserve` ->
  `postFuelTankLeakCostOnce`).
- Power: `reportGridOutage` (bounded `MAX_OUTAGE_DAYS` 30),
  `advancePowerNight`, `generatorUsable`, `lowGeneratorReserveAlert`,
  `refuel_generator`, `installedAutomationLoadKw`, `POWER_LOAD_SHEDDING_MODE`.
- Protected cultivation: `build_protected_structure` tool,
  `enableGreenhouseClimate`, `advanceGreenhouseNight`, `advanceProtectedNight`.
- Storage contents: bin/silo spoilage, storage explosion/combustion,
  confined-space entry gates.
- Fire/spill: fleet ignition/cleanup and spill seams; incident playbooks.

## Verdict

Every required failure class has a reachable public or Night path.
