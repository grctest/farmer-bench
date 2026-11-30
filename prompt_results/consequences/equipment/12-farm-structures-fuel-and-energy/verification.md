# Verification — farm structures, fuel and energy

No runtime behavior was re-probed. No tests, lint, typecheck, `lat check`, full check
chains, live providers, or public-dispatcher calls were executed; no fixed-seed probe
was authorized. Every claim below is a source check.

## Source checks performed

- Read the prompt, `prompts/consequences/README.md` (10 gates, matrix columns,
  anti-disappearance/anti-laundering rules), root `README.md`/`CHANGELOG.md` headers,
  and sampled `lat.md/` design docs (`navigation.md`, `machinery-labor.md`,
  `land-water.md`).
- Read current scenario, infrastructure, power, fuel, greenhouse, incident, water,
  energy, ledger and scoring sources before consulting any prior audit.
- Verified each cited `src/...#symbol` with directory-level content search and read
  the defining and calling sites; only real ids/symbols are cited.

## Symbols verified (live caller traced)

`STRUCTURES` values (barn/machine_shed/grain_bin_hopper/fuel_tank/water_system/
perimeter_fence), `buildStartingState`, `applyStructureWeatherDamage`,
`protectAssetsFromFlood`, `applyFloodAssetExposure`, `STRUCTURE_DAMAGE_EVENT_IDS`,
`STRUCTURE_BUILD_SPECS`, `buildFixedStructure`, `buildGrainBinStructure`,
`applyStructureConstruction`, `CONSTRUCT_CONDITION_GAIN_PCT`, `SANDBAGGING_COST_CENTS`,
`failedStorageSpoilageFactor`, `barnCapacityLossHead`, `FAILED_BARN_CAPACITY_LOSS_HEAD`,
`HOUSING_SQ_FT_PER_HEAD`, `SHED_SQ_FT_PER_IMPLEMENT`, `repairStructureToolEntries`,
`structuresToolEntries`, `applyStructureConditionWrite`, `resaleValueAtCondition`,
`auctionSettlement`, `DIESEL_PRICE_CENTS_PER_L`, `fuelBulkDiscountRate`,
`fuelDeliveryCostCents`, `dieselQuoteCentsPerL`, `machineFuelBurnL`,
`fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L`, `refuelToolEntry`,
`scheduleFuelDelivery` (module-private, live callers), `calibrateToolEntry`,
`INCIDENT_PLAYBOOKS`, `openIncident`, `respondToIncident`, `advanceIncidentsNight`,
`applyPlaybookAssetEffect`, `incidentAlerts`, `incidentContainmentRate`,
`PROTECTED_STRUCTURES`, `advanceProtectedNight`, `protectedYieldFactor`,
`buildProtectedStructure`, `ProtectedStructureKind`, `MAX_PROTECTED_STRUCTURES`,
`enableGreenhouseClimate`, `disableGreenhouseClimate`, `advanceGreenhouseNight`,
`greenhouseDiseaseFactor`, `GREENHOUSE_FAULT_DURATION_DAYS`,
`GREENHOUSE_SERVICE_COST_CENTS`, `CLIMATE_ENERGY_CENTS`, `greenhouseToolEntries`,
`manage_greenhouse`, `waterSystemStatus`, `powerAvailable`, `advancePowerNight`,
`reportGridOutage`, `reportStormGridOutage`, `generatorUsable`,
`lowGeneratorReserveAlert`, `installedAutomationLoadKw`, `MAX_OUTAGE_DAYS`,
`GENERATOR_FAILED_CONDITION_PCT`, `settlePowerExport`, `ENERGY_TECHNOLOGIES`,
`buildDigester`, `settleEnergyContracts`, `settleBiogasRevenue`, `applyDigestate`,
`digesterNavDeltaCents`, `diversifiedDecommissionLiabilityCents`,
`diversifiedDisposalProceedsCents`, `repair_structure`, `protect_flood_assets`,
`refuel_generator`, `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`,
`buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`,
`forcedLiquidationNav`, `assertStateInvariants`, `layUpCoverActive` (module-private,
live caller), `winterDiesel`/`FUEL_GELLING_RISK`/`FUEL_RESERVE_LOW` notice chain.

## Year-boundary and replay assertions (source-derived)

- Condition, storm/flood stamps, spoilage, outage counters, reserves and lots persist
  in state; no structure wipe or stamp reset was located; repair clears storm pct only
  at full condition; construct carries an idempotency stamp.
- Replay safety rests on per-event/per-construct stamps plus dispatcher idempotency
  (design-doc committed-artifact); energy settles at day 365 on metered output.

## Seed and ruleset identity

Seeds 1/2/3, `standard` ruleset, observability `full`, herd detail, `baseline`
perturbation, `standard` difficulty, `pragmatist` stance, 365-day horizon (730 days for
year-boundary claims). Runtime not re-probed, so seed-indexed outcomes are asserted
only as designed behavior, not observed runs.

## Unverified items

- Any runtime success, price level, or timing outcome (no probe authorized).
- `MAX_STORM_STRUCTURE_DAMAGE_PCT` / `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` enforcement
  beyond their in-module uses (module-private; no external caller possible).
- Fuel leak, fuel contamination, and machine-fire behavior (symbols absent; recorded
  as findings F-12-01/02/03, not as verified seams).
