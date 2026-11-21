# Constraint 4 — Drainage and utilities

**Verdict: Partial.** Tile installation, drainage settings, failed-asset blocking, and the power seam are all reachable and mutate real state; however tile never removes water from the soil, the controlled-outlet setting is ignored by blowout math, and a `generator` infrastructure asset is not backup power.

## Intent (design docs)

- `lat.md/land-water.md#Drainage` — `installTile` adds a system; `dailyTileDrainageMm` drains fields; `drainedWaterloggingFactor` improves conditions; `tileBlowoutProbability` models failures; `effectiveDrainageCoefficientMmPerDay` scales for condition/blocked outlet; `drainageTrafficabilityGain` reopens drained fields sooner.
- `lat.md/land-water.md#Farm utilities` — infrastructure inventory (wells, pumps, generators) carries failures that block field work; `powerAvailable` treats grid or an automatic-transfer generator with fuel as available; `manage_water_ops` writes a controlled-drainage setting.
- `lat.md/land-water.md#Water operations` — `setDrainageOutlet` writes a controlled-drainage setting on the field.

## Reality traced in code

| Symbol | Location | Current behavior |
|---|---|---|
| `installTile` | `src/farmbench/engine/tile-drainage.ts:78-85` | Pure helper; **no callers outside its own module** (grep). |
| `dailyTileDrainageMm`, `drainageTrafficabilityGain` | `tile-drainage.ts:103-112,183-187` | Also no production callers. |
| `effectiveDrainageCoefficientMmPerDay` | `tile-drainage.ts:91-100` | Applied to tile condition, blowout, and `outletBlocked` (not `outletControl`). |
| `drainedWaterloggingFactor` | `tile-drainage.ts:119-145` | Called from `src/farmbench/engine/agronomy.ts:823` and `spatial-nutrients-spray-health.ts:448` — discounts waterlogging stress only. |
| `tileReopensField` | `tile-drainage.ts:194-221` | Called from `agronomy.ts:661` — affects trafficability. |
| `tileBlowoutProbability`, `stormTileBlowoutProbability` | `tile-drainage.ts:256-295,302-336` | Accept `outletControl`/`outletSetDay` parameters but the math uses only `outletBlocked` (lines 282, 322-334) — the controlled-outlet setting is inert. |
| `applyTileBlowout` | `tile-drainage.ts:349-363` | Called from `agronomy.ts:476`; emits `TILE_BLOWOUT` notice and queues a `repair_tile` order (478-517). |
| `install_tile` tool | `src/farmbench/tools/registry/field-work.ts:717-850` | Charges `tileInstallationCostCents` (3,800,000¢ for 40 acres at 95,000¢/acre) and writes `field.drainage` directly (831-846). |
| `setDrainageOutlet` | `src/farmbench/engine/water-operations.ts:308-336` | Requires `field.drainage !== undefined` (line 315) — tile must exist first; writes `outletControl` + `outletSetDay`. |
| `infrastructureBlocksField`, `failedInfrastructureKinds` | `src/farmbench/engine/infrastructure-assets.ts:291-313` | Failed well/pump/fence/gate assets block field work; called at `src/farmbench/engine/scheduler/index.ts:343,475,779,821`. |
| `powerAvailable`, `reportGridOutage`, `advancePowerNight`, `installGenerator` | `src/farmbench/engine/power-system.ts:29-111` | Optional seam; absent seam = supplied. Auto-transfer needs `autoTransfer && generatorKw>0 && fuel>0`. |
| Power/infrastructure tools | `src/farmbench/tools/registry/operations.ts:685,712`; `src/farmbench/tools/registry/infrastructure.ts:21,65,105,151` | `report_grid_outage`, `get_power_status`, and four infrastructure-asset tools are registered. |

## Runtime evidence (seed 1, no provider)

`probe-main.ts`:

```
install_tile => OK :: {"fieldId":"F-001","costCents":3800000,"system":{"spacingM":15,"depthM":1.1,"drainageCoefficientMmPerDay":12,"installCostCentsPerAcre":95000},...}
DRAINAGE {"acres":40,"tileInstalled":true,"tile":{...},"wetSpotFraction":0,"waterwayFraction":0,"tileCondition":1,"waterwayCondition":1}
manage_water_ops(outlet controlled) => OK :: {"fieldId":"F-001","mode":"controlled"}
status outlets = [{"fieldId":"F-001","mode":"controlled","setDay":2}]
report_grid_outage(days=3) => OK :: {"days":3,"powerAvailable":false}
get_power_status => OK :: {"power":{"gridUp":false,"generatorKw":0,"generatorFuelL":0,"autoTransfer":false,"outageDaysRemaining":3},"available":false}
register_infrastructure_asset(kind=well) => OK :: {"id":"well-2","kind":"well","conditionPct":80,"dueDay":120,"repairCostCents":100000}
```

`probe3.ts` (pivot service, belongs to utilities): `manage_water_ops pivot → OK`, uniformity `70 → 78` (+8); `inspect_pivot {uniformityPct:60}` writes 60 and reports `clogged:true, underWateredShare:0.25` — the caller can set uniformity for free, defeating the priced service.

## What held / what did not

- **Held:** installation writes a real drainage record and costs real cash; waterlogging stress and trafficability read it; blowouts roll from the seed, emit notices, and queue repairs; failed infrastructure blocks work through the scheduler; grid outage flips `powerAvailable` to false with a real countdown; all four infrastructure tools are reachable. These match v2 `land-expansion-leasing-farmer/stage-5` "what works now".
- **Did not hold:** the three advertised drainage helpers (`installTile`, `dailyTileDrainageMm`, `drainageTrafficabilityGain`) are dead — tile lowers a stress curve but never removes water from `soil.waterMm` (v2 `LE-14`). `setDrainageOutlet` writes a field setting the blowout math never reads (v2 `LE-14`). A `generator` infrastructure asset is not backup power — that requires `install_automation_asset('generator_auto_transfer')` (v2 doc drift note). `inspect_pivot` lets a caller set uniformity at no cost, bypassing `servicePivot`'s 6,000¢ price.

**Cross-classification:** *guarded* for reachability and blocking semantics; *partial* for drainage physics and power/doc alignment. See [findings-and-fixes.md](findings-and-fixes.md) F8/F9.
