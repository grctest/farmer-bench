# Stage 4 — Shared asset

## Intended behaviour

The cooler or generator is debited once per use across all three enterprises, with wear, fuel and power following the same state.

## Trace — generator / power seam

1. **Exposed** — `source-verified`.
   - `buy_automation` (`src/farmbench/tools/registry/operations.ts:767`) purchases automation assets; `get_power_status` (`operations.ts:1045`, `phase: '*'`) reports the grid, generator capacity, fuel, transfer-switch condition, low-reserve alert, `available: powerAvailable(state)` and the export quote; `report_grid_outage` (`:996`) triggers an outage.
   - `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` = 20 kW is the capacity and fuel installed by one registered `generator` asset (`installGenerator`, line 571).
   - `get_action_capacity` is separate and does not include power; the power readout lives in `get_power_status`.

2. **Reachable** — `source-verified`.
   - `installGenerator(state, kw, fuelL, { grantAutoTransfer })`: a registered `generator` infrastructure asset supplies kW and fuel only (`grantAutoTransfer: false`), while a purchased generator asset installs automatic transfer. Both share one `PowerState` (`generatorKw`, `generatorFuelL`).

3. **Executed** — `source-verified` (static).
   - `generatorUsable` (`power-system.ts:165`) refuses when `generatorKw <= 0`, `generatorFuelL <= 0`, or `generatorInfrastructureFactor(state) <= 0` (a failed generator asset).
   - `installedAutomationLoadKw` (`power-system.ts:194`) sums `AUTOMATION_POWER_KW[asset.kind]` over automation assets with `conditionPct > 0`.
   - `powerAvailable` (`power-system.ts:268`) is true when the grid is up, else `generatorUsable && generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw`.
   - `advancePowerNight` (`power-system.ts:427`) burns `generatorNightFuelLitres(generatorKw, generatorFuelL)` once per outage night, debits `utilities` and credits `cash` in one posting, decrements `generatorFuelL` and persists `outageNights`/`outageFuelUsedL`/`outageFuelCostCents`. `wearGeneratorSwitch` (`power-system.ts:401`) wears the transfer switch once per carrying night.
   - `reportGridOutage` (`power-system.ts:281`) sets `gridUp=false` and a bounded `outageDaysRemaining`.

4. **One state, one debit** — `source-verified`.
   - Generator fuel and wear are farm-wide (one `PowerState`, one burn per night), not per enterprise. That satisfies "debited once" but **not** "allocated across the three enterprises" → **TESC-01**.

5. **Power does not cover greenhouse/cooler** — `source-verified`.
   - `advanceGreenhouseNight` (`greenhouse-climate.ts:470`) charges `CLIMATE_ENERGY_CENTS[mode] * greenhouseEnergyFactorForDay(...)` through `chargeGreenhouseEnergyOrNotice` (`greenhouse-climate.ts:346`) → `chargeGreenhouseEnergy` (`:319`) which posts `utilities`/`cash` unconditionally with **no `powerAvailable` check and no generator draw**.
   - The flower cooler's `postFlowerCoolerOperatingCost` (`infrastructure-assets.ts:835`, called from `market-system.ts:572`) likewise posts `utilities` + `storage` → `cash` with no power coupling.
   - Thus, across dairy + greenhouse + apiary, the shared generator/power budget only gates automation assets, and the greenhouse/cooler bills are not contended against it → **TESC-06**.

## Trace — cooler / cold-storage seam

1. **Exposed** — `source-verified`.
   - The planted cooler is `FLOWER_COOLER_BUILD_SPEC` (built by `build_structure`; `src/farmbench/engine/infrastructure-assets.ts:399`) and the farm's cold-storage class (`flowerCoolerStructures`, `:429`). Dairy's bulk tank is a machine (`bulk_tank` in `catalog/data/equipment.json`) with cooler capacity modelled in `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick`.

2. **Executed** — `source-verified`.
   - `postFlowerCoolerOperatingCost` (`infrastructure-assets.ts:835`) iterates `flowerCoolerStructures`, builds once key `flower-cooler-operating:<structureId>:<yearIndex>:<day>` (`flowerCoolerOperatingOnceKey`, :828), and posts once per structure per day: debits `utilities` (energy) and `storage` (handling), credits `cash`. `flowerCoolerOperatingCostCents` (`:796`) computes the load-point-adjusted cost.
   - Coupling: `flowerCoolerLoadBunches` (`:447`) reads the lots held in that structure; `flowerLotCoolingGate` (`:497`) and `flowerCoolerCapacityGate` (`:553`) gate storage and sale.

3. **Settled / durable** — `source-verified`.
   - The once key is persisted on the ledger posting, so a second call in the same day skips. Structure condition is read from `structure.condition` and the linked infrastructure asset.
   - There is no `enterpriseId` on the posting; the cost is a farm-level `utilities`/`storage` expense (TESC-01).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| One shared generator kW/fuel state; 20 kW per registered generator | `source-verified` | `power-system.ts#GENERATOR_REGISTRATION_KW`, `#installGenerator` |
| Generator fuel burns once per outage night and decrements the single fuel pool | `source-verified` | `power-system.ts#advancePowerNight` |
| `powerAvailable` compares generator kW to automation-only load | `source-verified` | `power-system.ts#installedAutomationLoadKw`, `#powerAvailable` |
| Fuel/wear/energy postings carry no `enterpriseId` (TESC-01) | `source-verified` | `engine/ledger.ts#LedgerPosting` (no cost-centre field); `postWorkOrderCosts`, `postFlowerCoolerOperatingCost`, `advancePowerNight` |
| Cooler operating cost is once-keyed per structure/day | `source-verified` | `infrastructure-assets.ts#postFlowerCoolerOperatingCost` |
| Greenhouse climate energy ignores `powerAvailable` (TESC-06) | `source-verified` | `greenhouse-climate.ts#chargeGreenhouseEnergy`, `#advanceGreenhouseNight` |
| A three-enterprise contention for the generator is actually exercised at runtime | not established | no runtime probe |

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass (generator, cooler, greenhouse energy tools) |
| Reachable | Pass |
| Executed | Not runtime-probed; source shows a single generator state and once-keyed cooler cost |
| Effective | Partial — no per-enterprise allocation (TESC-01); greenhouse/cooler energy not coupled to power (TESC-06) |
| Observable / recoverable | Pass for generator (`powerAvailable`, reserve hours, outage notices, `refuel_generator`) |
| Settled / durable | Pass (once key, single posting) |
| Repeatable / economical | Not established |

