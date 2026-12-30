# Gate 1 — Triggerable and reachable

Evidence class: **source-verified** (no runtime probe).

## Public surfaces and handlers

| Case | Tool / action | Registration & availability | Handler | Engine mutation | Night/scheduler caller |
|---|---|---|---|---|---|
| Storm/flood structure damage | event system (no direct tool) | `systems.ts#standardSystemNames` includes `events` when events option present | `events.ts#createEventSystem` | `applyStructureWeatherDamage`, `applyMachineStormDamage`, `applyFloodAssetExposure` | `events` tick (night) |
| Protect flood assets | `protect_flood_assets` | phase `M/A/E`, `tools/registry/infrastructure.ts:925` | `protectAssetsFromFlood` (`infrastructure-assets.ts:1865`) | stamps `floodProtected`/`floodSafe` + through-day | event night consumes exposure |
| Repair structure | `repair_structure` | phase `M/A/E`, `machinery-repair.ts:502`; requires `constructReady` bound to a completed construct work order | `applyStructureConditionWrite` | condition + resale; clears `stormDamagePct` at 100 | none |
| Build structure | `build_structure` | phase `M/A/E`, `structures.ts:453` | `buildFixedStructure` / `buildGrainBinStructure` / `buildFlowerCoolerStructure` | appends structure + asset | none |
| Sell structure | `sell_structure` | phase `M/A/E`, `structures.ts:219` | `auctionSettlement` | removes structure/asset/pond, ledger | none |
| Repair infrastructure | `repair_infrastructure_asset` | phase `M/A/E`, `infrastructure.ts:319` | `repairInfrastructureAsset` | condition → 100, clears `failed` | none |
| Inspect infrastructure | `inspect_infrastructure_asset` | phase `M/A/E`, `infrastructure.ts:273` | `inspectInfrastructureAsset` | defect roll | none |
| Refuel / order yard fuel | `refuel` | phase `M/A/E`, `machinery-logistics.ts:791` | `refuelToolEntry` | tank litres, grade stamp, delivery schedule | `deliverDueFuel` (morning) |
| Fuel leak settlement | no direct tool; derives from tank condition | `machinery-system.ts#applyYardTankLeak` (called at line 733) | `fuelTankLeakSettlement`, `postFuelTankLeakCostOnce` | ledger containment/cleanup + `FUEL_TANK_LEAK` | machinery Night |
| Generator refuel | `refuel_generator` | phase `M/A/E`, `infrastructure.ts:788` | `refuelGenerator` inline | `power.generatorFuelL` | none |
| Grid outage | `report_grid_outage` (+ storm path in events) | `operations.ts:1013`, `events.ts:1148` | `reportGridOutage`, `reportStormGridOutage` | `power.gridUp=false`, `outageDaysRemaining` | `advancePowerNight` |
| Greenhouse climate | `manage_greenhouse` | `tools/registry/greenhouse.ts:45` | `enableGreenhouseClimate`, `setGreenhouseClimate`, `serviceGreenhouseClimate` | field climate seam | `advanceGreenhouseNight` (labor Night) |
| Greenhouse structure | `build_protected_structure` path in `crop-animal-expansion.ts:218` | field-level gate | `buildProtectedStructure` | structure row + field cover | `advanceProtectedNight` |
| Digester | `build_digester` in `diversification.ts:368` | phase, herd-scale + `powerAvailable` gate | `buildDigester` | structure + ledger + liability | `settleBiogasRevenue` |
| Energy contracts | `settle_energy_contracts` | `diversification.ts:316` | `settleEnergyContracts` | ledger + export meter | `systems.ts` energy auto-settle |

## Reachability verdicts

- Opening structures, protected structures, energy sites and the power seam are all reachable from
  the public dispatcher: `scenario.ts#STRUCTURES` (111), `#OPENING_DIESEL_LOT` (68),
  `#OPENING_INFRASTRUCTURE` (166), `buildStartingState` (522).
- Storm / flood / fire / breakdown events are reachable through `systems.ts#standardSystemNames` →
  `events` tick; `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:121`) is consumed at
  `events.ts:1182`.
- **Gap (F-02):** no writer sets a diesel `fuelContaminationPct`/`fuelQualityStamp` to contaminated
  after the opening clean lot (`scenario.ts:77`); `stampMachineFuelQuality` (`machinery.ts:2350`) has
  zero callers. So the `FUEL_CONTAMINATED` branch of `fuelLotExitGate` (`fuel-pricing.ts:103`) is only
  reachable from a forged save, not from live play. `requireWinter` grade refusal is reachable
  through `refuel` (`machinery-logistics.ts:1010`).
- **Gap (F-01):** `perimeter_fence` (`scenario.ts:154`) is never read by any caller; its condition
  cannot trigger an escape, predation or compliance consequence.
- `fuelTankLeakLitres` (`machinery.ts:2375`) and `applyFuelTankLeakReserve` (`machinery.ts:2390`)
  are dead helpers; the live leak path is `tankLeakLossLitres` → `fuelTankLeakSettlement` →
  `applyYardTankLeak` (`findings-and-fixes.md#F-05`).

## Evidence

`source-verified`: `events.ts:1182-1223`, `infrastructure-assets.ts:1495-1650`, `1865-2090`,
`machinery-system.ts:2314-2375`, `power-system.ts:281-460`, `greenhouse-climate.ts:113-180,470-600`,
`protected-cultivation.ts:267-430`.