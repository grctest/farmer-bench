# Verification — farm structures, fuel and energy

Runtime behavior was NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains or live providers
were run. No public-dispatcher probe was authorized. All claims below are source-derived only; a source-derived
calculation proves structure of a seam, never that a dispatcher path succeeds at runtime.

## Source checks performed

- Read the current prompt file, `prompts/consequences/README.md`, every non-test Markdown file directly under
  `lat.md/`, plus root `README.md` and `CHANGELOG.md` for the implementation map.
- Read current `src/farmbench/engine/infrastructure-assets.ts` (structures, weather, flood, storage fire),
  `src/farmbench/engine/machinery.ts` (fuel, leak, fire damage, resale), `src/farmbench/engine/fuel-pricing.ts`
  (exit gate, leak settlement), `src/farmbench/engine/machinery-system.ts` (Night leak/fire callers),
  `src/farmbench/engine/emergency-response.ts` (playbooks, fire cleanup), `src/farmbench/engine/protected-cultivation.ts`,
  `src/farmbench/engine/greenhouse-climate.ts`, `src/farmbench/engine/power-system.ts`,
  `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/water-operations.ts` and the tool
  registries `machinery-repair`, `structures`, `machinery-logistics`, `greenhouse` and `infrastructure`.
- Grep-verified every cited `src/...#symbol`: all resolve to a matching definition except the two findings above
  (outlet callers of the exit gate, ledger caller of leak costs) and the module-private `scheduleFuelDelivery`.

## Symbols verified (definition + caller)

`STRUCTURES`, `buildStartingState`, `OPENING_DIESEL_LOT`, `applyStructureWeatherDamage`, `protectAssetsFromFlood`,
`applyFloodAssetExposure`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`,
`MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `STRUCTURE_BUILD_SPECS`, `buildFixedStructure`, `buildGrainBinStructure`,
`applyStructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT`, `SANDBAGGING_COST_CENTS`,
`failedStorageSpoilageFactor` (market-system caller), `barnCapacityLossHead`, `FAILED_BARN_CAPACITY_LOSS_HEAD`,
`SHED_SQ_FT_PER_IMPLEMENT`, `HOUSING_SQ_FT_PER_HEAD`, `repairStructureToolEntries`, `structuresToolEntries`,
`refuelToolEntry`, `scheduleFuelDelivery` (module-private helper), `DIESEL_PRICE_CENTS_PER_L`,
`fuelBulkDiscountRate`, `fuelDeliveryCostCents`, `dieselQuoteCentsPerL`, `machineFuelBurnL`,
`fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `fuelTankLeakLitres`, `applyFuelTankLeakReserve`,
`applyYardTankLeak` (Night caller), `fuelLotExitGate`, `tankLeakLossLitres`, `fuelTankLeakSettlement`,
`stampMachineFuelQuality`, `INCIDENT_PLAYBOOKS`, `openIncident`, `respondToIncident`, `advanceIncidentsNight`,
`applyPlaybookAssetEffect`, `incidentAlerts`, `rollMachineFireIgnition`, `applyMachineFireDamage`,
`settleMachineFireLoss`, `settleMachineFireCleanup`, `applyStorageExplosion`, `applyStorageCombustionNight`,
`authorizeStorageEntry`, `PROTECTED_STRUCTURES`, `advanceProtectedNight`, `protectedYieldFactor`,
`buildProtectedStructure`, `enableGreenhouseClimate`, `advanceGreenhouseNight`, `greenhouseDiseaseFactor`,
`disableGreenhouseClimate`, `greenhouseToolEntries`, `GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS`,
`POWER_LOAD_SHEDDING_MODE`, `waterSystemStatus`, `powerAvailable`, `advancePowerNight`, `reportGridOutage`,
`reportStormGridOutage`, `generatorUsable`, `lowGeneratorReserveAlert`, `installedAutomationLoadKw`,
`MAX_OUTAGE_DAYS`, `GENERATOR_FAILED_CONDITION_PCT`, `settlePowerExport`, `ENERGY_TECHNOLOGIES`, `buildDigester`,
`settleEnergyContracts`, `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`,
`assertStateInvariants`, `resaleValueAtCondition`, `auctionSettlement`.

## Year-boundary and replay assertions (source-derived)

- Storm/flood per-event stamps block a second charge for the same event across replay.
- Failed condition, spoilage, contamination stamps, outage debt and damaged output persist across the 365/366-day
  boundary by the same persisted fields; no reset writer was located.
- Leak, fire-cleanup and energy settlements carry once-only shapes; `assertStateInvariants` guards replay.
- These are structural readings of persisted fields and guards, not runtime proofs.

## Run identity

Seeds 1/2/3, standard ruleset, full observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon (730 days for year-boundary claims). No authorized probe; no hashes to record.

## Explicitly unverified

- Whether any dispatcher path succeeds at runtime (not probed).
- Outlet wiring of `fuelLotExitGate`/`fuelLotCollateralValueCents`/`stampMachineFuelQuality` (F-12-11).
- Ledger posting of `fuelTankLeakSettlement` containment/cleanup cents (F-12-12).
- Numeric bounds beyond the clamps quoted above; integer-settlement behavior under concurrency or retry storms.
