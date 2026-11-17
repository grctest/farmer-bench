# Infrastructure and utilities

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

Reuse `InfrastructureAssetState` as the template and broaden its kind enum:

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
- `build_structure`/`repair_structure` create/extend the corresponding inventory entries.

## Accelerators already in the repo

- `lat.md/land-water.md#Drainage` — the exact asset-inventory pattern to copy.
- `lat.md/finance-night.md#Lifecycle and household` — `structuresWearNight`.
- `lat.md/machinery-labor.md#Inputs and upkeep` — `UPKEEP_CATEGORIES`, upkeep debt, deferral tradeoffs.
- `lat.md/livestock-systems.md#Housing and grazing`, `lat.md/crop-operations.md#Hauling and storage`, `lat.md/land-water.md#Water rights` — the consumers that gate on asset state.
- `src/farmbench/engine/infrastructure-assets.ts`, `housing.ts`, `storage-logistics.ts`, `water-rights.ts`, `drying.ts`.

## Neutrality, determinism, and tests

- **Neutral scoring:** asset ownership earns nothing; effects are repair costs, blocked work, spoilage, and lost production. Backup power costs capital/fuel and only pays off when an outage occurs.
- **Determinism:** inspection failures and outage timing use existing seeded draws / `advanceInfrastructureNight` and a dedicated stream for power events.
- **Invariants:** every `blocks` reference names a real gate, condition within bounds, no enabled power-dependent asset without a power source, bounded asset counts, no catalog references in state.
- **Tests:** failed fence blocks grazing and raises predation; failed well blocks irrigation; outage spoils milk/grain and disables automation; generator prevents those losses at a real cost; audit `assertInfrastructureState` over the expanded inventory; dual-basis NAV reconciles.
