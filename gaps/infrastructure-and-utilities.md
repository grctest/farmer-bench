# Infrastructure and utilities

> **Implementation status — Phase 3 (leverage):** the infrastructure inventory now covers fences, gates, barns, silos, grain bins, wells, pumps and generators; a power seam models outages, automatic transfer and nightly fuel burn, with a bounded `report_grid_outage` tool and a `get_power_status` readout. See `lat.md/land-water.md#Farm utilities`. Failed wells/pumps refuse irrigation, failed fences/gates refuse pasture assignment, failed barns cut usable housing capacity, and failed grain bins/silos raise nightly grain shrink (depth batches).


## Gap

The simulation has a genuine asset inventory for *some* infrastructure: `InfrastructureAssetState` covers ditches, culverts, lanes, and field entrances, with condition, due days, seeded inspection failures, repair costs, `infrastructureBlocksField`, `advanceInfrastructureNight`, and `assertInfrastructureState` (`lat.md/land-water.md#Drainage`, `src/farmbench/engine/infrastructure-assets.ts`). Tools `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `fence_check` exist in the registry.

But other farm infrastructure is only a generic "structure wear" line: `structuresWearNight` (`lat.md/finance-night.md#Lifecycle and household`), `repair_structure`, `build_structure`, and the upkeep categories (`UPKEEP_CATEGORIES`, `upkeepDebtByCategory`, `lat.md/machinery-labor.md#Inputs and upkeep`). There is no per-asset condition/repair inventory for:

- fences and gates (only a `fence_patrol` chore and predicate band),
- barns, silos, sheds, and grain-handling structures,
- wells, pumps, and irrigation mains,
- on-farm power and backup generation.

Also, `power_outage` is already an event kind (`src/farmbench/engine/weather.ts` event list), but there is no decision about backup power and no consequence path beyond generic events.

This is farm-work infrastructure only — it does not model family housing or life.

## Proposal

### 1. Extend the asset-inventory pattern to all farm infrastructure

Reuse `InfrastructureAssetState` as the template and broaden its kind enum. Note the current inventory has exactly four kinds (`ditch`, `culvert`, `lane`, `field_entrance`), one annual `dueDay` per kind, and a hard `MAX_INFRASTRUCTURE_ASSETS = 100`; extending it means adding kinds, per-kind due days/repair costs, and keeping the cap meaningful (or deliberately raising it with a golden review):

```ts
type FarmAssetKind =
  | 'ditch' | 'culvert' | 'lane' | 'field_entrance'   // existing
  | 'fence' | 'gate'                                  // new
  | 'barn' | 'silo' | 'shed' | 'grain_bin'            // new (structure-linked)
  | 'well' | 'pump' | 'irrigation_main'               // new
  | 'generator' | 'solar_array' | 'wind_turbine';     // new (ties to new-profit-enterprises.md)
```

Each asset: condition, due-inspection day, seeded failure probability, repair cost, repair lead time, and a `blocks` field naming what work it gates. Keep the same nightly roll pattern (`advanceInfrastructureNight`) and the same "failed asset blocks field work" semantics (`infrastructureBlocksField`).

- **Fences** gate grazing/pasture rotation (`checkRotation`, `grazePaddock`, `lat.md/livestock-systems.md#Housing and grazing`) and modify the predation band (see `animal-care-expansion.md#Active predation control`).
- **Wells/pumps** gate `checkIrrigationFeasibility`, `wellCapacityMm`, and `irrigationEnergyCostCents` (`lat.md/land-water.md#Water rights`, `#Irrigation timing`).
- **Grain bins/silos** tie to `storageCapacityAvailable`, `binMixingSpoilageShare`, `siloHeatingRisk` (`lat.md/crop-operations.md#Hauling and storage`).
- **Barns/sheds** tie to `checkHousingCapacity`, `HOUSING_FULL`, and `structuresWearNight`.

### 2. Power and backup as a real utility

- Add a `powerState` to the utilities seam: grid availability (from events/weather), on-site generator capacity, fuel reserve, automatic-transfer capability, and which assets depend on continuous power.
- Add `buy_generator`, `refuel_generator`, and extend `set_automation` with `generator_auto_transfer` (see `costed-automation-upgrades.md`).
- Consequences:
  - **Cold chain:** a power outage degrades `dairyTankTick` temperature and can trigger `tankDumpNotice` milk loss (`lat.md/livestock.md#Dairy and processing`).
  - **Automation:** automated feeding/milking/ventilation/greenhouse systems stop or degrade during outages (the automation doc's failure modes).
  - **Grain drying/aeration:** `planDryerBatch`, `aerationEquilibriumMoisturePct`, `mycotoxinRiskIndex` (`lat.md/crop-operations.md#Hauling and storage`) are interrupted, raising spoilage.
  - **Milking schedule:** robotic milker output drops and hands are still required.
- The agent chooses whether the generator is worth its capital/fuel cost — genuine tradeoff, no default.

### 3. Tools and observation

- Extend `get_infrastructure_status` to list all assets with condition, due days, failure notices, and what each blocks. Add `get_power_status`.
- Keep `register_infrastructure_asset`/`inspect_infrastructure_asset`/`repair_infrastructure_asset` as the single management surface; extend their schemas rather than adding parallel ones.
- `create_housing` (animals), `repair_structure`, and `register_infrastructure_asset` manage the existing entries; there is **no** `build_structure` tool today, so a structure-creation path must be added (or `register_infrastructure_asset` extended) to create barn/silo/fence/generator entries. Note the lingering `SuccessionTransferState` type in this module is an out-of-scope artifact — leave it alone.

## Accelerators already in the repo

- `lat.md/land-water.md#Drainage` — the exact asset-inventory pattern to copy.
- `lat.md/finance-night.md#Lifecycle and household` — `structuresWearNight`.
- `lat.md/machinery-labor.md#Inputs and upkeep` — `UPKEEP_CATEGORIES`, upkeep debt, deferral tradeoffs.
- `lat.md/livestock-systems.md#Housing and grazing`, `lat.md/crop-operations.md#Hauling and storage`, `lat.md/land-water.md#Water rights` — the consumers that gate on asset state.
- `src/farmbench/engine/infrastructure-assets.ts`, `housing.ts`, `storage-logistics.ts`, `water-rights.ts`, `drying.ts`.

## Implementation guide

### Where to start

- `lat.md/`: `lat.md/land-water.md#Drainage`, `lat.md/finance-night.md#Lifecycle and household`, `lat.md/machinery-labor.md#Inputs and upkeep`, `lat.md/livestock-systems.md#Housing and grazing`, `lat.md/crop-operations.md#Hauling and storage`, `lat.md/land-water.md#Water rights`.
- `src/farmbench/engine/infrastructure-assets.ts` — `INFRASTRUCTURE_ASSET_KINDS`, `InfrastructureAssetState`, `infrastructureDueDay`, `advanceInfrastructureNight`, `assertInfrastructureState`, `MAX_INFRASTRUCTURE_ASSETS`.
- Consumers to gate: `engine/housing.ts` (grazing/predation), `engine/water-rights.ts` (irrigation), `engine/storage-logistics.ts` + `engine/drying.ts` (bins/dryers), `engine/livestock-operations` (cold chain).
- Tools: `src/farmbench/tools/registry/infrastructure.ts`, `registry/machinery-repair.ts` (`repair_structure`), `registry/housing.ts` (`create_housing`).
- `engine/state/advanced-systems-state.ts` for a power seam if kept alongside automation.

### Build sequence

1. Extend `INFRASTRUCTURE_ASSET_KINDS` with fence/gate/barn/silo/bin/well/pump/generator/solar/wind; add per-kind `infrastructureDueDay` cases and repair-cost bands. Decide whether to raise `MAX_INFRASTRUCTURE_ASSETS` (golden review) or keep it and prioritize.
2. Wire each asset's `blocks`/consumer: failed fence → grazing block + predation band; failed well → `checkIrrigationFeasibility`; failed bin/dryer → spoilage; failed barn → `checkHousingCapacity`.
3. Add a small `powerState` (grid available, generator capacity, fuel, auto-transfer, dependent assets) and an outage path from the existing `power_outage` event.
4. Extend `register_infrastructure_asset`/`inspect_infrastructure_asset`/`repair_infrastructure_asset` and add `buy_generator`/`refuel_generator`; add `get_power_status`.
5. Add invariants for the expanded inventory and power dependency.

### Implementation considerations

- **Copy the existing pattern exactly.** `advanceInfrastructureNight` is the seeded nightly roll; reuse it rather than inventing a new failure driver.
- **Keep the cap meaningful.** The inventory is bounded for a reason; per-tick loops over assets must stay within `PERFORMANCE_BUDGETS`.
- **There is no `build_structure` tool.** To create barns/silos/generators you must add a creation path (extend `register_infrastructure_asset` or add `build_structure`) — `create_housing` is animal-only and `repair_structure` assumes an existing structure.
- **Leave `SuccessionTransferState` alone** — it is an out-of-scope lingering type.
- **Golden:** a run that never fails or buys an asset must be unchanged; power-outage effects need a deterministic draw.

### Test hooks

- Unit: failed fence blocks grazing and raises predation; failed well blocks irrigation; failed bin raises spoilage.
- Integration: outage spoils milk/grain and stops automation; generator prevents it at capital+fuel cost; `get_power_status` reflects dependents.
- Invariants: `assertInfrastructureState` over the expanded inventory; `blocks` references a real gate.

## Neutrality, determinism, and tests

- **Neutral scoring:** asset ownership earns nothing; effects are repair costs, blocked work, spoilage, and lost production. Backup power costs capital/fuel and only pays off when an outage occurs.
- **Determinism:** inspection failures and outage timing use existing seeded draws / `advanceInfrastructureNight` and a dedicated stream for power events.
- **Invariants:** every `blocks` reference names a real gate, condition within bounds, no enabled power-dependent asset without a power source, bounded asset counts, no catalog references in state.
- **Tests:** failed fence blocks grazing and raises predation; failed well blocks irrigation; outage spoils milk/grain and disables automation; generator prevents those losses at a real cost; audit `assertInfrastructureState` over the expanded inventory; dual-basis NAV reconciles.
