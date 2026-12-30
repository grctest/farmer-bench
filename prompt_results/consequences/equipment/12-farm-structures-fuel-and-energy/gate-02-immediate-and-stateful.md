# Gate 2 — Immediate and stateful

Evidence class: **source-verified** (no runtime probe).

## First material mutation per chain

| Chain | Trigger | First persisted mutation | Exact symbol |
|---|---|---|---|
| Storm/fire wind on structures | event `fire`/`hail`/`derecho`/`blizzard`/`winter_storm` | `structures[].condition` reduced by `severity * 40` (bounded), `stormDamagePct` accumulated, `cause`/`lastStormDamageDay` stamped, resale recomputed from stable full basis; matching assets lose `conditionPct` and get `failed` at ≤20 | `infrastructure-assets.ts#applyStructureWeatherDamage` (1495), `accumulatedStormDamagePct`, `failedAssetStamp`, `applyStructureConditionWrite` (`machinery.ts:527`) |
| Flood exposure | active `flood` event + open `flood` incident at Night | machines lose condition and `lastFloodDamageEventId`; structures lose `exposurePct` (cold stores 0.5×) | `infrastructure-assets.ts#applyFloodAssetExposure` (1940) |
| Flood protection | `protect_flood_assets` | `floodProtected`/`floodSafe` + `floodProtectedThroughDay/YearIndex` stamps | `infrastructure-assets.ts#protectAssetsFromFlood` (1865) |
| Monthly wear | Night `day % 30 === 0` | every structure `condition - 0.5` (rounded to 0.1) and resale recomputed | `finance/structure-wear-night.ts#structuresWearNight` (12) |
| Grain-bin failure | failed `grain_bin`/`silo` asset on the lot's linked structure | Night grain shrink uses `failedStorageSpoilageFactor` multiplier (probe: `1 + 0.25`, capped 2) | `infrastructure-assets.ts#failedStorageSpoilageFactor` (1387), `market-system.ts:652` |
| Fuel tank leak | `fuel_tank` condition < 100 at machinery Night | `fuelTankLeakSettlement` books containment (850c/L) + cleanup (1,200c/L) once per tank-year-day; `FUEL_TANK_LEAK` notice; lot quantity restored, only cash leaves | `machinery-system.ts#applyYardTankLeak` (2314), `fuel-pricing.ts#fuelTankLeakSettlement` (226) |
| Fuel refuel | `refuel` from yard/pump | `machinery.machines[].fuelTankL`, `winterDiesel`; yard lots consumed FIFO via `consumeDiesel`; next-morning `scheduled` delivery scheduled and prefunded | `machinery-logistics.ts:960-1140`, `scheduleFuelDelivery` (1250) |
| Generator outage | `report_grid_outage` / storm | `power.gridUp=false`, `outageDaysRemaining`, `cause`; `applyPowerAvailabilityBucket` | `power-system.ts#reportGridOutage` (281), `applyPowerAvailabilityBucket` (252) |
| Greenhouse fault | seeded `GREENHOUSE_FAULT_CHANCE_PER_NIGHT` (0.004) | `field.greenhouseClimate.fault` (kind + `untilDay`), `humidityPct`, `degreeHours` | `greenhouse-climate.ts#advanceGreenhouseNight` (470) |
| Protected structure condition | structure condition row changes | `field.protectedStructure.conditionPct` synced | `protected-cultivation.ts#syncProtectedStructureConditions` (364) |
| Digester build | `build_digester` | new `structures[]` row, `equipment` debit, `accounts_payable` decommission liability | `diversified-enterprises.ts#buildDigester` (1331) |
| Energy contract settle | year-end / `settle_energy_contracts` | ledger revenue + export meter credit | `diversified-enterprises.ts#settleEnergyContracts` (1061) |

## Stateful confirmation

- All mutations write typed fields on `structure`/`asset`/`machine`/`power`/`field`/`ledger`/
  `scheduled`, and `runTick` runs `assertStateInvariants` after every tick
  (`tick.ts:83`, `state/invariants.ts#assertStateInvariants`, 256).
- Structured state bounds are enforced: `assertStructures` rejects condition outside 0..100,
  negative capacity/resale and invalid setpoints (`state/invariants.ts:887`).
- `applyStructureWeatherDamage` recomputes resale through `applyStructureConditionWrite` so a
  one-write condition loss is immediately reflected in `resaleValueCents`.

## Gaps recorded

- `perimeter_fence` has no stateful consequence (F-01).
- `water_system` partial condition does not change `supplyL` until it reaches 0 (F-03).
- A `fire` event writes the same structure twice in one tick (F-04).

## Evidence

`source-verified`: `infrastructure-assets.ts:1495-1650,1865-2090,1346-1450`,
`finance/structure-wear-night.ts:12-42`, `machinery-system.ts:2314-2375`, `power-system.ts:252-460`,
`greenhouse-climate.ts:470-600`, `protected-cultivation.ts:364-430`.