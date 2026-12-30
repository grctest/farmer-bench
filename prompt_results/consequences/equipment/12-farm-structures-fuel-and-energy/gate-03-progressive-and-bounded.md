# Gate 3 — Progressive and bounded

Evidence class: **source-verified** (no runtime probe).

## Clamps and bounds (with exact symbols)

| Quantity | Bound | Symbol |
|---|---|---|
| One storm-event structure loss | `min(40, severity*40)` pct | `infrastructure-assets.ts#applyStructureWeatherDamage` (1495), `MAX_STORM_STRUCTURE_DAMAGE_PCT` (130) |
| Repeated storm stamp | `accumulatedStormDamagePct` sums events, capped at total lost condition | `infrastructure-assets.ts` (1455) |
| Flood exposure | `min(15, severity*15)` pct; + runoff bonus capped 10 pct | `applyFloodAssetExposure` (1940), `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (133), `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` (136) |
| Cold-store flood loss | `0.5 ×` normal; protected cold store `0.5 ×` remaining | `COLD_STORE_FLOOD_DAMAGE_FACTOR` (138), `COLD_STORE_FLOOD_PROTECTION_FACTOR` (139) |
| Failed storage spoilage factor | `min(2, 1 + 0.25 × failedBins)`; worst-of for cooler | `failedStorageSpoilageFactor` (1387), `FAILED_BIN_SPOILAGE_STEP` (1371) |
| Failed barn capacity loss | 20 head per failed barn, `Math.max` over the two barn seams | `FAILED_BARN_CAPACITY_LOSS_HEAD` (1346), `barnCapacityLossHead` (1352) |
| Structure repair gain | caller gain clamped to 25 pct/call, condition capped 100 | `machinery-repair.ts#repair_structure` (502), `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` (48) |
| Construct work-order gain | 10 pct, never caller-supplied | `infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` (118) |
| Monthly structure wear | 0.5 pct per 30 days | `finance/structure-wear-night.ts` (12) |
| Fuel tank leak | `tankLeakLossLitres` 0 at ≥40, `max(1, round((40-cond)*2))` below; ≤80 L at 0 | `fuel-pricing.ts#tankLeakLossLitres` (192) |
| Fuel tank leak cost | 850c/L containment + 1,200c/L cleanup, one posting per tank-year-day | `fuelTankLeakSettlement` (226), `postFuelTankLeakCostOnce` (271) |
| Tank reserve floor | machine tanks never burn below 5 L | `machinery.ts#FUEL_TANK_RESERVE_L` (1475), `fuelBurnAgainstReserve` (1568) |
| Yard tank capacity | 2,000 L | `machinery.ts#YARD_TANK_CAPACITY_L` (1469) |
| Fuel delivery / bulk discount | 5% ≥1,000 L, 2% ≥500 L; delivered price = max(120, quote) + 15c/L fee | `fuel-pricing.ts#fuelBulkDiscountRate` (27), `fuelDeliveryCostCents` (40) |
| Generator outage | 1..30 nights; storm outage `min(30, max(1, ceil(sev*4)))` | `power-system.ts#MAX_OUTAGE_DAYS` (131), `stormOutageDays` (522) |
| Generator burn | `max(1, kw*0.05)` litres per carried night | `generatorBurnForNight` (405) |
| Generator failure gate | asset condition ≤20 or `failed` disables backup | `GENERATOR_FAILED_CONDITION_PCT` (128), `generatorInfrastructureFactor` (138) |
| Greenhouse fault | 0.004/night chance, 7-day duration, `GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS=1500` if it self-clears unrepaired | `greenhouse-climate.ts:41-57` |
| Greenhouse disease | humidity above 78 threshold raises factor up to 2; beneficials cut up to 0.5 | `greenhouseDiseaseFactor` (228) |
| Protected structure cap | 20 installed | `protected-cultivation.ts#MAX_PROTECTED_STRUCTURES` (61) |
| Energy contract floor | contracted floor on non-export share; prorated by install day | `settleEnergyContracts` (1061) |
| Sandbagging cost | 25,000c when no active flood window | `infrastructure-assets.ts#SANDBAGGING_COST_CENTS` (165) |

## Progressive behaviour

- Structure condition loss compounds across storms via `accumulatedStormDamagePct` and the
  per-event `stormDamagePct` reset only at full repair; monthly wear independently ratchets
  condition down. A failed bin raises spoilage every Night until repaired (`market-system.ts:652`).
- Fuel leak cost is paid each tank-day (once per `tankId:yearIndex:day`), and the leak draw grows as
  condition falls.
- Generator fuel drains per carried outage night and a low-reserve alert appears under 2 nights
  (`lowGeneratorReserveAlert`, 914).

## Explicitly weak / bounded gaps

- **F-03:** `waterSystemStatus` (`water-operations.ts:274`) treats `water_system` condition as
  binary (failed at 0); partial condition (e.g. 40) does not derate `supplyL`. Only `pump`/`well`
  infrastructure assets derate linearly via `infrastructureKindFactor` (`infrastructure-service.ts:197`).
- **F-04:** The `fire` event both applies `burnedStructures` (+25) and is included in
  `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:121`), so the same structure is charged
  25 + `severity*40` in one event. Structures also lack the per-event `lastStormDamageEventId` that
  assets carry, so re-running the same event would compound again.
- `applyStructureWeatherDamage` has no structure-level once-key; the asset path dedupes per event id
  but the structure path does not.

## Evidence

`source-verified`: constants and functions listed above; `events.ts:1182-1223`;
`infrastructure-assets.ts:1495-2090`; `machinery-repair.ts:502-650`; `power-system.ts:281-640`;
`greenhouse-climate.ts:470-600`.