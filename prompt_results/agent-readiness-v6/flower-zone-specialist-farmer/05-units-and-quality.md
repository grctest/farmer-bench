# 5 — Units and quality per zone

## Scope

Trace `fieldZonesYieldFactor`, `dailyQualityProduct`, and `withStandTelemetry`; verify the `bunch` unit is preserved per zone and that no `bu` fallback or root-weight unit converts a flower lot. Record any unit leak as a finding.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical 365-day opening; `F-001` two 20-ac zones |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks |
| Evidence | `source-verified` only |

## Evidence matrix

| Gate | Public tool / action (schema) | Handler | Engine / mutation | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Unit at mint | `harvest_field` zone path | `createZonedHarvestWorkOrder` → `applyZoneDECommit` → `harvestZone` | `isFlower ? FLOWER_SALE_UNIT : stand.yieldUnit`; `quantity = yieldPerAcre × zone.acres`; flower `moisturePct:null`, `testWeight:null` | lot `unit:'bunch'`, integer quantity; flower grade on `storageQuality.flowerQuality` | lot visible via `get_inventory`; grade via `FLOWER_CUT_STATUS` alert | lot value = `quantity × valueCentsPerUnit` | `src/farmbench/engine/crop-zones.ts#harvestZone` (~1410–1500), `flower-contract.ts#FLOWER_SALE_UNIT` | source-verified |
| Yield factor applied once | — | `plantZone` | per-zone `zoneFactor` applied inside `plantZone`; `fieldZonesYieldFactor` is not re-applied in `zoneCropValues` | — | — | — | `field-zones.ts#fieldZonesYieldFactor` (157); `realism/zone-nav.ts#zoneCropValues` comment | source-verified |
| Daily quality | — | `advanceZoneTick` | `dailyQualityProduct` over six categories; zone `qualityForZone` (agronomy) supplies water/nutrient/thermal/pest/management; `advanceZoneTick` multiplies thermal by `kill.floweringHeatFactor` | `qualityHistory` persisted per zone; `cumulativeQuality` | `get_zone_detail` exposes pest/disease, not history | — | `phenology.ts#dailyQualityProduct` (882), `crop-zones.ts#advanceZoneTick` (~830–895) | source-verified |
| Flower grade heat branch | — | `harvestQualityOverlay` | **calls `evaluateFlowerQuality` without `floweringHotDays`** (input type omits the field) | `stand.floweringHotDays` persisted but never priced into the grade | — | — | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (892; call at 970), `flower-quality.ts#flowerHarvestGrade` (55) | source-verified |
| Hot-day reset | — | agronomy Night / zone tick | telemetry writes `floweringHotDays` only when `> 0`; cool-day zero is never persisted; zone reset after a non-final cut does not clear it | hot-day counter is effectively monotonic per stand and carries across cuts | `crop:flowering_heat` alert only reads `field.cropStand` (whole field) | — | `agronomy.ts` (~2006), `crop-zones.ts#advanceZoneTick` (~887), `crop-zones.ts#harvestZone` reset (~1575), `crop-zones.ts#withStandTelemetry` (1949), `observe-alerts.ts` (~1607) | source-verified |
| Telemetry parity | — | `withStandTelemetry` | field-only helper writes `emergedPlantsPerAcre`, `floweringHotDays`, `infectionPressure`, `hailDamagePct`, `frostDamagePct`, `waterStressKyStage`, `etDeficitFactor`, etc. onto `field.cropStand` | zone stands only receive `floweringHotDays`, `frostDamagePct`, `pestLevel`, `diseaseLevel` from `advanceZoneTick`; no zone analogue of `withStandTelemetry` | — | — | `crop-zones.ts#withStandTelemetry` (1949) — no zone caller | source-verified |
| Bunch → mass conversion | — | `lotQuantityKg`, `rawLotQuantityKg` | flower bunches convert via `flowerBunchesToPounds` then kg; unknown unit / non-flower bunch returns `undefined`/0; `isRootWeightUnit` excludes `bunch` | no bushel fallback | — | NAV inventory uses lot value | `postharvest.ts#lotQuantityKg` (230), `value-added-processing.ts#rawLotQuantityKg` (268), `storage-logistics.ts#isRootWeightUnit` (289) | source-verified |
| Night decay | — | `advanceStoredCropQuality` | flower lots decay vase life/grade monotonically; no cooler stamp → `no_cooler` defaults (24C/55%RH); `flowerCoolingGate`/`lot.storageStructureId` selects cooler setpoints | `storageQuality.flowerQuality` and `lastFlowerDecayOrdinal` persisted | `FLOWER_CUT_STATUS`, `flowerCoolerAlerts` | value haircut with grade | `crop-quality.ts#advanceStoredCropQuality` (~1325–1435), `flower-quality.ts#advanceFlowerQuality` | source-verified |
| Non-flower post-harvest line | `process_harvest_lot` | `processHarvestLot` | flower lot is only rejected from `flower_grading` when *not* flower; a flower bunch lot can enter `wash_pack`/`hydro_cooler`/`forced_air_cooler`/`grader_sizer` | unit stays `bunch` but grade/quantity are re-derived by produce rules | — | — | `postharvest.ts#processHarvestLot` (~575) | source-verified |

## Result

**Partially functional.** The `bunch` unit is preserved end-to-end for zoned flower lots: `harvestZone` mints bunches with null grain moisture/test weight, `harvestToInventory` rounds to an integer count, `lotQuantityKg`/`rawLotQuantityKg` use the flower net-weight contract for mass-based paths, and `isRootWeightUnit` never classifies a bunch as a root weight.

Defects: (1) the flower grade's persisted hot-day band is dead because `harvestQualityOverlay` omits `floweringHotDays` (FZ-02); (2) `floweringHotDays` never resets to 0 or across cuts (FZ-03); (3) zone stands do not receive the full `withStandTelemetry` payload (FZ-10); (4) a bunch lot can be run through non-flower post-harvest lines (FZ-14). No runtime probe was performed.
