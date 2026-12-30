# Gate 2 — Immediate and stateful

**Verdict: Functional** (source-verified; two seam caveats F-01 / F-02 affect the
magnitude, not the existence, of the first mutation).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `plant_field`, `harvest_field`, `manage_storage action=hold_flowers`, `settle_florist_demand`, `sell_direct`, `irrigate_field`, `fertilize_field` |
| Registration / availability predicate | `harvest_field` only at `flowering` inside a catalog window with `cutsThisYear < expectedCutsPerYear`; `settle_florist_demand` requires an open day settlement key |
| Handler | `applyFlowerHarvestCompletion` (`crop-completion.ts:1392`), zoned branch (`crop-zone-commit.ts:1440`), `holdFlowers` (`storage.ts:1871`), `settleFloristDemand` |
| Engine mutation | Cut: stand `flowerCutting.cutsThisYear += 1`, non-final stand resets `stage='planted'`, `gddAccrued=0`, quality history cleared; new `FL-*` bunch lot with `grade` and `flowerQuality`; soil nutrient export (whole-field only); `harvestLog` row. Hold: `storageStructureId` + `holdingTempC=3.5` + `holdingRhPct=92.5` + `storedYearIndex/Day`. Settlement: inventory consumption + `flowerDemand.settlements[]` + ledger posting |
| Scheduler / Night caller | `advanceStoredCropQuality` (Night) mutates `flowerQuality.remainingVaseLifeDays`, `damagePct`, `turgorPct`, `grade`, `quantity` and `valueCents` |
| Persisted state | `fields[].cropStand.flowerCutting`, `fields[].zones[].cropStand.flowerCutting`, `inventory[]` (unit `bunch`, integer-ish quantity), `extendedSystems.flowerDemand.settlements`, `extendedSystems.flowerCutLabour.postings`, `ledger.postings` |
| Observation / alert | `get_field_status` (`flowerCutting` block), `get_inventory` (lot grade/vase life), `FLOWER_EXPIRY_DEADLINE` / `FLOWER_SETTLEMENT` notices |
| Recovery action | `hold_flowers`, `sell_direct`, `disposeFlowerLot`, `repair_structure` for a failed cooler |
| Buyer / disposal gate | `settle_florist_demand` (`QUALITY_REFUSED` / `COOLING_REQUIRED`), `sell_direct` (`UNACCEPTED_GRADE`, `COOLING_REQUIRED`), `disposeFlowerLot` (25 c/bunch) |
| Ledger / NAV settlement | `postLedgerEntry` for cut labour, cooler build/operating, sale, disposal; `growingCropValueCents` reads `cutsThisYear` |
| Exact source symbol | `applyFlowerHarvestCompletion`, `flowerHarvestReady`, `holdFlowers`, `settleFloristDemand`, `advanceFlowerQuality`, `evaluateFlowerQuality` |
| Evidence class | `source-verified` |

## First material mutation per trigger

| Trigger | First persisted change | Symbol |
|---|---|---|
| Plant off-window (late) | stand seeded with reduced `yieldPotentialPerAcre` via `plantingDateYieldFactor` | `timing-curves.ts:175`, `crop-completion.ts:856`, `crop-zones.ts:517` |
| Skip irrigation | stand `etDeficitFactor` / `cumulativeQuality` fall each tick | `yield.ts` `WATER_STRESS_KY.cut_flowers` |
| Skip N | daily `nutrientQuality` falls → `cumulativeQuality` | `crop-nutrients.ts` `nitrogenStressFactor` |
| Skip pollination | `qualityHistory[].pollinationFactor < 1` | `agronomy.ts:1435`, `bees.ts#pollinationFactor` |
| Cut at `flowering` | new bunch lot + `cutsThisYear` increment | `crop-completion.ts:1392`, `crop-zone-commit.ts:1440` |
| Cut outside window / before flowering / fifth cut | no mutation, `CROP_NOT_MATURE` | `flowerHarvestReady` |
| Skip cut in a window | no lot minted; no field-history row | `applyFlowerHarvestCompletion` not called |
| Hold warm | lot `storageStructureId` absent; Night decay uses `NO_COOLER_TEMPERATURE_C` 24 °C / `NO_COOLER_RH_PCT` 55 % | `flower-quality.ts` (`decayPerDay = 4.75`) — except whole-field F-01 |
| Buyer refusal of cull | inventory removed, `losses`/`cash` posting `25 c × bunches` | `disposeFlowerLot` |
| Settlement | inventory consumed; `flowerDemand.settlements[]` appended; `cash` debit `crop_sales` credit | `settleFloristDemand` |

## Caveat

The whole-field harvest stamps `holdingTempC: 3.5` onto a lot with no
`storageStructureId` (F-01), and the zoned harvest omits the soil N/P/K debit and
the `daysDelayed` grade penalty (F-02). Both still produce a stateful first
mutation; they change its downstream magnitude.
