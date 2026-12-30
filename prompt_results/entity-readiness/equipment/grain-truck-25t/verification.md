# Verification

Source-first re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe, `bun test` or live model provider was run.

## Recorded configuration

| Field | Value |
|---|---|
| Seed | `farmbench` (dispatcher default) |
| Ruleset | default (`resolveRunConfig` defaults) |
| Opening scenario | `buildStartingState(catalog)` (standard opening fleet) |
| Horizon | 365 days / 4 phases per day |
| Runtime probe | not performed (no operator authorization) |

## Source symbol anchors

| Anchor | File | Symbol | Exported | Role / reachability |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | loads/validates the truck row |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | includes `haul`/`unload_grain`/`transport_machine` |
| `src/farmbench/catalog/equipment.ts#validateMachine` | yes | yes | yes | admits the truck row |
| `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` | yes | yes | yes | crop handling profiles (not elevators) |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | live in Night/tick |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | live via applyMachineWear |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | live in tick |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | live in capability gate |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | 40 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | hours-based burn |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | 100 h clock |
| `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | yes | Night service quote |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | used by buy_machine |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | used by lease_machine |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | yes | used by sell_machine |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | used by configure_machine |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | used by machineRepairQuote |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | used by dealerRepairQuoteCents |
| `src/farmbench/engine/machinery.ts#repairNetNavCents` | yes | yes | yes | returned by repair_machine |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | valuation basis |
| `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | yes | yes | yes | sale quote / NAV write |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | auction hammer |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | yes | 3% + transport |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | includes `tyres` |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | `tyres: 365` |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | 0.25 summer-diesel freeze |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes | max 8%/night |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | Night/tick pass |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | internal | invoked from createMachinerySystem (not exported; reachable) |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | internal | invoked from createMachinerySystem |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | yes | yes | yes | 8,500 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | bin capacity gate |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes | yes | storage moisture check |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | shared diesel quote |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | yes | `refuel` tool |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | status/buy/sell/repair scheduler entries |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation surface |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 4-phase tick |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | balanced ledger |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | NAV opening/terminal |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | post-invoke in dispatcher |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 0.25 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | n/a (registry string) | tool name, single registration |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | grading only, not payload (F-GT-03) |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | admits `recommendationId` |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | internal | runs every phase |

## Code-path spot checks

| Check | Result |
|---|---|
| `grain_truck_25t` row exists once, `kind: truck`, `tier: T1`, `lead_time_days: 7`, `fuel_l_per_km: 0.35`, `payload_tons: 25`, `fuel_capacity_l: 300` | confirmed (`catalog/data/equipment.json`) |
| Starting fleet row has `condition 60 / engine_hours 6500 / resale_value_cents 2200000` | confirmed |
| Single registration for every machinery tool (`buy_machine`, `sell_machine`, `lease_machine`, `repair_machine`, `schedule_maintenance`, `configure_machine`, `calibrate_equipment`, `refuel`, `lay_up_machine`, `unload_grain`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`) | confirmed via `rg "name: '"` |
| `haulLoadGate` payload = floor(25*2000/56) = 892 bu; spring axle = floor(15000*3/56) = 803 bu | confirmed |
| `roadHaulBurnL` uses `chargedRoadKm(order)` (field plan distance) for a live order | defect confirmed (F-GT-01) |
| `unload_grain` refuses trucks (`grainTankCapacityBu` undefined) | defect confirmed (F-GT-02) |
| `HAUL_DISTANCE_KM` max is 42 km (26 mi) < `FARM_CDL_EXEMPT_MILES = 150` | defect confirmed (F-GT-04) |
| `queueIdleCents` returned by `haul_load` but only posted in `settle_elevator`/`sell_spot` | defect confirmed (F-GT-05) |
| `hire_contractor` `hauling`/`trucking` recorded-only | defect confirmed (F-GT-06) |
| `machineCapabilityVerdict` refuses non-capable bound machines for haul/unload/transport | confirmed |
| `applyMachineWear` formula `min(5, hours*wearFactor*0.1*weatherMultiplier*(1+overload))` | confirmed |
| Cold vs warm `wearFactor` = 4 vs 0.5 | confirmed |
| `breakdownHazard` formula + 0.6 cap | confirmed |
| `repairDowntimeDays` 2/4 base + 0/5/2 parts − express − yard, floor 1 | confirmed |
| `auctionSettlement` 3% + 15,000, `AUCTION_MARKET_NOISE_PCT` 0.1, `AUCTION_RELIST_COST_CENTS` 7,500 | confirmed |
| `scoreFarmRun` NAV includes `state.machinery.machines[].resaleValueCents` | confirmed |
| `assertStateInvariants` called from `runner/dispatcher.ts` post-invoke | confirmed |

## lat.md references checked

`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
`lat.md/machinery-labor.md` (`#Machinery wear`, `#Fuel and logistics`,
`#Acquisition and auctions`, `#Shop, parts and preventive maintenance`),
`lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md`,
`lat.md/crop-operations.md#Hauling and storage`, `lat.md/marketing-channels.md#Elevator and freight`,
`lat.md/compliance-trade.md`, `lat.md/weather.md`, `lat.md/land-water.md`,
`lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`,
`lat.md/tool-domains.md`, `lat.md/core-primitives.md`, `lat.md/state-model.md`,
`lat.md/invariants.md`, `lat.md/tools.md#Observations`, `lat.md/simulation.md#Tick ordering`,
plus root `README.md` and `CHANGELOG.md`.

All present; the `#Heading` anchors for Hauling and storage, Elevator and freight, Machinery
wear, Fuel and logistics, Acquisition and auctions, Observations and Tick ordering resolve.

## Evidence-class summary

- `source-verified`: all findings and stage traces in this report.
- `committed-artifact`: not relied on.
- `runtime-probed`: none.
- `historical`: prior prompt notes only.

