# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree for
`prompts/consequences/equipment/12-farm-structures-fuel-and-energy.md`.

## Runtime status (explicitly not re-probed)

- **No runtime probe was authorized.** No fixed-seed dispatcher call, `bun test`, lint, typecheck,
  `lat check`, full checks or live provider was run.
- Therefore every claim in this report is **source-verified** only. No `runtime-probed` or
  `committed-artifact` claim is made.
- Replay and 730-day year-boundary assertions below are **source-derived**, not executed.

## Source anchor resolution

| Anchor | File | Found |
|---|---|---|
| `src/farmbench/engine/scenario.ts#STRUCTURES` | scenario.ts | yes (111, module-local) |
| `src/farmbench/engine/scenario.ts#buildStartingState` | scenario.ts | yes (522) |
| `src/farmbench/engine/scenario.ts#OPENING_DIESEL_LOT` | scenario.ts | yes (68, module-local) |
| `src/farmbench/engine/state/storage-state.ts#StructureState` | storage-state.ts | yes (11) |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | infrastructure-assets.ts | yes (1495) |
| `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | infrastructure-assets.ts | yes (1865) |
| `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` | infrastructure-assets.ts | yes (1940) |
| `#STRUCTURE_DAMAGE_EVENT_IDS` | infrastructure-assets.ts | yes (121) |
| `#MAX_STORM_STRUCTURE_DAMAGE_PCT` | infrastructure-assets.ts | yes (130) |
| `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT` | infrastructure-assets.ts | yes (133) |
| `#STRUCTURE_BUILD_SPECS` | infrastructure-assets.ts | yes (376) |
| `#buildFixedStructure` / `#buildGrainBinStructure` | infrastructure-assets.ts | yes (943 / 1006) |
| `#applyStructureConstruction` | infrastructure-assets.ts | yes (1731) |
| `#CONSTRUCT_CONDITION_GAIN_PCT` | infrastructure-assets.ts | yes (118) |
| `#SANDBAGGING_COST_CENTS` | infrastructure-assets.ts | yes (165) |
| `#failedStorageSpoilageFactor` | infrastructure-assets.ts | yes (1387) |
| `#barnCapacityLossHead` / `#FAILED_BARN_CAPACITY_LOSS_HEAD` | infrastructure-assets.ts | yes (1352 / 1346) |
| `#HOUSING_SQ_FT_PER_HEAD` / `#SHED_SQ_FT_PER_IMPLEMENT` | infrastructure-assets.ts | yes (148 / 156) |
| `#applyStorageExplosion` / `#applyStorageCombustionNight` / `#authorizeStorageEntry` | infrastructure-assets.ts | yes (2492 / 3072 / 2335) |
| `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` | machinery-repair.ts | yes (742) |
| `src/farmbench/tools/registry/structures.ts#structuresToolEntries` | structures.ts | yes (215) |
| `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` | machinery.ts | yes (527) |
| `#resaleValueAtCondition` | machinery.ts | yes (493) |
| `#auctionSettlement` | machinery.ts | yes (2218) |
| `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` | fuel-pricing.ts | yes (22) |
| `#fuelBulkDiscountRate` | fuel-pricing.ts | yes (27) |
| `#fuelDeliveryCostCents` | fuel-pricing.ts | yes (42) |
| `#fuelLotExitGate` | fuel-pricing.ts | yes (103) |
| `#fuelLotOutletGate` | fuel-pricing.ts | yes (166) |
| `#tankLeakLossLitres` | fuel-pricing.ts | yes (192) |
| `#fuelTankLeakSettlement` | fuel-pricing.ts | yes (226) |
| `#postFuelTankLeakCostOnce` | fuel-pricing.ts | yes (267) |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | machinery.ts | yes (1499) |
| `#machineFuelBurnL` | machinery.ts | yes (1627) |
| `#fuelBurnAgainstReserve` | machinery.ts | yes (1568) |
| `#FUEL_TANK_RESERVE_L` | machinery.ts | yes (1475) |
| `#fuelTankLeakLitres` / `#applyFuelTankLeakReserve` | machinery.ts | yes (2375 / 2390) — zero callers |
| `#stampMachineFuelQuality` | machinery.ts | yes (2350) — zero callers |
| `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` | machinery-logistics.ts | yes (1250, module-local) |
| `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | emergency-response.ts | yes (40) |
| `#openIncident` / `#respondToIncident` | emergency-response.ts | yes (410 / 489) |
| `#advanceIncidentsNight` | emergency-response.ts | yes (695) |
| `#applyPlaybookAssetEffect` | emergency-response.ts | yes (191) |
| `#incidentAlerts` | emergency-response.ts | yes (818) |
| `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES` | protected-cultivation.ts | yes (18) |
| `#ProtectedStructureKind` | protected-cultivation.ts | yes (58) |
| `#MAX_PROTECTED_STRUCTURES` | protected-cultivation.ts | yes (61) |
| `#advanceProtectedNight` | protected-cultivation.ts | yes (400) |
| `#protectedYieldFactor` | protected-cultivation.ts | yes (167) |
| `#buildProtectedStructure` | protected-cultivation.ts | yes (267) |
| `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` | greenhouse-climate.ts | yes (113) |
| `#advanceGreenhouseNight` | greenhouse-climate.ts | yes (470) |
| `#greenhouseDiseaseFactor` | greenhouse-climate.ts | yes (228) |
| `#disableGreenhouseClimate` | greenhouse-climate.ts | yes (149) |
| `#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS` | greenhouse-climate.ts | yes (57) |
| `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` | greenhouse.ts | yes |
| `src/farmbench/engine/water-operations.ts#waterSystemStatus` | water-operations.ts | yes (274) |
| `src/farmbench/engine/power-system.ts#powerAvailable` | power-system.ts | yes (268) |
| `#advancePowerNight` | power-system.ts | yes (427) |
| `#reportGridOutage` | power-system.ts | yes (281) |
| `#reportStormGridOutage` | power-system.ts | yes (553) |
| `#generatorUsable` | power-system.ts | yes (165) |
| `#lowGeneratorReserveAlert` | power-system.ts | yes (914) |
| `#installedAutomationLoadKw` | power-system.ts | yes (194) |
| `#MAX_OUTAGE_DAYS` | power-system.ts | yes (131) |
| `#GENERATOR_FAILED_CONDITION_PCT` | power-system.ts | yes (128) |
| `#settlePowerExport` | power-system.ts | yes (741) |
| `#POWER_LOAD_SHEDDING_MODE` | power-system.ts | yes (873) |
| `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES` | diversified-enterprises.ts | yes (95) |
| `#buildDigester` | diversified-enterprises.ts | yes (1331) |
| `#settleEnergyContracts` | diversified-enterprises.ts | yes (1061) |
| `src/farmbench/engine/observe.ts#buildObservation` | observe.ts | yes (5509) |
| `src/farmbench/engine/tick.ts#runTick` | tick.ts | yes (83) |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | ledger.ts | yes (150) |
| `src/farmbench/engine/scoring.ts#computeNav` | scoring.ts | yes (1141) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | invariants.ts | yes (256) |
| `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition` | machinery-system.ts | yes (1764, module-local) |
| `src/farmbench/engine/machinery-system.ts#applyYardTankLeak` | machinery-system.ts | yes (2314, module-local) |

## Caller / liveness checks performed

- `rg` over `src/` confirmed each cited engine function has at least one live caller except:
  - `fuelTankLeakLitres` (0), `applyFuelTankLeakReserve` (0), `stampMachineFuelQuality` (0),
    `perimeter_fence` (only scenario declaration).
- `applyStructureWeatherDamage` called from `events.ts:1189`; `applyMachineStormDamage` from
  `events.ts:1196`; `applyFloodAssetExposure` from `events.ts:1217`; `protectAssetsFromFlood` from
  `infrastructure.ts:1017`; `failedStorageSpoilageFactor` from `market-system.ts:652`,
  `crop-quality.ts:1401`, `storage.ts:2686`; `barnCapacityLossHead` from `housing.ts:471`;
  `advanceYardTankLeak`/`applyYardTankLeak` from `machinery-system.ts:733`;
  `advanceInfrastructureNight` from `automation.ts:574`; `advanceProtectedNight` from
  `automation.ts:893`; `advancePowerNight` from `automation.ts:897`; `advanceIncidentsNight` from
  `labor-system.ts:563`; `advanceGreenhouseNight` from `labor-system.ts:576`;
  `structuresWearNight` from `finance-system.ts:159`; `settleEnergyContracts` from
  `systems.ts:180`.
- `availableToolsForState` / registry entries confirmed for the public tools (all phase `M/A/E` or
  `*` as noted).

## Replay / idempotency assertions (source-derived, not executed)

| Assertion | Evidence |
|---|---|
| Yard tank leak cost posts once per tank-year-day | `fuel-pricing.ts#postFuelTankLeakCostOnce`, once-key `fuel-tank-leak:<tank>:<year>:<day>` |
| Machine fire cash loss posts once per fire event | `machinery-system.ts#settleMachineFireLoss` (`machine-fire-loss:<fireEventId>`) |
| Fire-site cleanup posts once per fire | `emergency-response.ts#settleMachineFireCleanup` (`machineFireCleanupOnceKey`) |
| Incident response cost posts once per (incident, action) | `incidentResponseOnceKey` |
| Incident unmitigated loss posts once per (incident, deadline) | `incidentLossOnceKey` |
| Energy contract pays once per site-year | `energySettlementOnceKey` via `settleEnergyContracts` |
| Power export credits once per (year, credit sequence) | `powerExportSettlementOnceKey` via `settlePowerExport` |
| Digester capital and decommission liability post once | `digester-capital:*`, `decommissionBookingOnceKey` |
| Structure sale/repair cannot mint NAV | `structureSaleGrossCents` capped at booked cost; repair cost from full basis |
| Structure storm damage has **no** per-event dedupe | structures lack `lastStormDamageEventId`; assets have it |

## Year-boundary assertions (source-derived, not executed)

- Year rollover is only `clock.yearIndex + 1` (`clock.ts:140`); no field reset of structure
  condition/stamps, grain spoilage, fuel grade/contamination, outage debt or incidents exists.
- `constructYearIndex` re-arms next year (`applyStructureConstruction` at 1731-1802), so the
  construction ledger is year-scoped.
- Absolute-ordinal fields (`greenhouseClimate.fault.untilDay`) survive rollover by construction.

## Checks run in this audit (read-only)

- `rg`/`sed` source inspection only.
- No `bun test`, lint, typecheck, `lat check`, runtime dispatch or provider call was executed.

## Not verified

- Actual runtime ordering, numeric NAV deltas and replay equality (no probe authorized).
- Whether a 730-day run makes any structure/settlement path throw (source suggests it does not).
- Whether the `fire` double-charge (F-04) changes a specific seed's NAV in practice.