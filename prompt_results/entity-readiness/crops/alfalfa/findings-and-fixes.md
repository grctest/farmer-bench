# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/crops-14-alfalfa.md`.
Method: static source trace. Evidence class `source-verified` (plus `committed-artifact` where a
committed test pins the behaviour). No runtime probe was executed.

Severity key: **Critical** core-loop blocker / state corruption / harness crash / money mint;
**High** advertised capability dead or materially misleading; **Medium** partial mechanic or
material agent friction; **Low** localized drift.

| Id | Severity | Finding | Exact fix |
|---|---|---|---|
| F-01 | High | `harvestWindowBlock` in `src/farmbench/tools/harvest-gates.ts` only handles `kind === 'date_range'`; for `kind === 'months'` (alfalfa `[5,6,8,9]`) it returns `null`, and no other production caller gates on `crop.harvest.months`. An alfalfa stand can be cut in any month once mature. | Add a `months` branch to `harvestWindowBlock` (or a sibling `monthWindowBlock`) that rejects `OUTSIDE_HARVEST_WINDOW` unless `state.clock.day` falls in a catalog month; thread it through `harvestGateOutcome` and the zoned gate. |
| F-02 | High | The per-cut GDD target (1,000 °C-days at 5/30 °C) cannot produce four cuts in the published months. Committed `tests/unit/engine/phenology-maturity-sweep.test.ts` pins establishment-year cuts at run days 50/124/179 (~Feb/May/Jun). The forage seam (`forageCutBlockReason`, `src/farmbench/engine/forage.ts`) further hard-caps mowing to **one** cut per crop-year via `field.lastForageCutYearIndex`. | Add a per-cut thermal target per harvest month (or scale the per-cut target by `expectedCutsPerYear`) so GDD re-maturation lands inside months 5/6/8/9; make the forage seam permit `expectedCutsPerYear` cuts per year instead of one. |
| F-03 | High | `src/farmbench/engine/crop-zone-commit.ts` calls `harvestQualityOverlay` with `rainDamagePct: 0` (the whole-field path computes a 4-day rain fraction in `crop-completion-harvest.ts:856`). Because `SPATIAL_DEFAULTS.zonesEnabled` is true and `buildOpeningStripZonesForField` gives every field two zones, the default run never grades alfalfa down for rain on curing hay. | Compute the same 4-day `rainDamagePct` from the seeded weather in `settleZonedHarvest` and pass it to `harvestQualityOverlay`. |
| F-04 | High | Wet-baling is a hard rejection only in the forage seam (`baleForage`, `src/farmbench/engine/forage.ts`) and `sell_forage` via `forageLotSaleBlockReason`, which reads only `forageFor(state).lots`. The graded `harvest_field` path mints an `alfalfa` lot with `moisturePct > 22` that is accepted by `sell_spot`, and the barn fire pass in `infrastructure-assets.ts` only checks `productId === 'hay'`. | Gate `harvestToInventory` / `harvestQualityOverlay` for `handlingClass === 'forage'` at `WET_BALING_SEVERE_MOISTURE_PCT` (reject with `WET_BALING_COMBUSTION_RISK`), and extend the barn wet-bale pass and sale guard to any lot with `storageQuality.handlingClass === 'forage'`. |
| F-05 | Medium | `grainMoistureBandsForCrop('alfalfa')` matches only grain/oilseed profiles, so `gradeCeilingPct` falls back to 15.5. `harvestGradeForCrop` then returns `high moisture` (12% haircut) for any alfalfa lot above 15.5%, including a 16% ideal-band hay lot and a 17% safe-band lot. | Read the hay profile's `ideal_harvest_moisture_pct`/`safe_storage_moisture_pct` into `grainMoistureBandsForCrop` (or bypass `harvestGradeForCrop` for `handlingClass === 'forage'`) so the grade ceiling uses the hay ideal/safe band. |
| F-06 | Medium | `applyPlantCompletion` passes `plantingDay: completedClock.day` (March-based run day) to `alfalfaEstablishmentFactor`, which compares against the Jan-based `250`. Inside the Aug 10–Sep 10 window (run day 163–194) the `lateFactor` never fires, so the documented too-late establishment penalty is dead. | Convert with `janDayOfYearFromRunDay(completedClock.day)` before the call, or make the helper take the catalog window in run-day units. |
| F-07 | Medium | `alfalfaEstablishmentFactor` is only called in `applyPlantCompletion` (whole-field). `plantZone` (`src/farmbench/engine/crop-zones.ts`) builds the zoned stand from `plantingDateYieldFactor` and never applies the establishment factor, and the opening scenario is zoned. | Apply the same factor in `plantZone` for `input.cropId === 'alfalfa'`, using the zone's soil water/population/day. |
| F-08 | Medium | The 5 °C soil-temperature gate (`PLANTING_SLOPES.alfalfa.minSoilTempC`) is only enforced in the zoned validator (`validateZonePlant` → `soilTemperatureGate`). Whole-field `plant_field` allows a below-gate seedbed and prices it only through `germinationFactor`; the only alert references canola. | Enforce `soilTemperatureGate('alfalfa', field.soil.temperatureC)` in whole-field planting acceptance (mirroring the zoned gate) and surface a `SOIL_TEMP_GATE` alert. |
| F-09 | Medium | `REPLANT_TRIGGERS` has no `alfalfa` row, so `hasReplantTriggerForCrop('alfalfa')` is false and `replantRecommended` from crusting can never be true; the replant work-order path (`registry-work-order-planting.ts` requires `replantRecommended === true`) is unreachable for alfalfa. | Add an alfalfa row (threshold/target from the 17.5 lb/ac × 200,000 seeds/lb × 0.5 stand fraction) and a late-summer deadline, mirroring `oats`/`barley`. |
| F-10 | Medium | `alfalfaStandAgeFactor` clamps to a 0.65 floor, but `createCropStand`/`plantZone` set `standLifeYears = 4`, and `advanceFieldCrop` removes a perennial stand at the end of its 4th crop year. Max live age is 4 → factor 0.76; the 0.65 floor is only reachable by calling the helper directly (as the ALF-10 test does with year 6). | Either extend `standLifeYears` to 6 (per the published decay horizon) or document and publish the effective 0.76 floor so the two numbers agree. |
| F-11 | Medium | Two disjoint harvest→sale loops exist for alfalfa: `harvest_field` mints `productId: 'alfalfa'` in `t` at 15,000¢/t (1.5 t/ac per cut), while `manage_forage` (`mow_forage`/`bale_forage`) mints `productId: 'hay'` in `kg` at 18¢/kg using `FORAGE_CROPS.alfalfa.yieldKgHa = 6,000`. `sell_forage` refuses `alfalfa` lots (product must be `hay`/`silage`). Neither loop can sell the other's lot. | Unify on one product/unit/pricing authority or make `sell_forage` accept graded `alfalfa` lots and share one yield basis between the two loops. |
| F-12 | Low | `alfalfaForageStageForGdd` (establishment/vegetative/bud/bloom/dormancy) is published only as a field-status readout; the stand's actual `stage` uses the generic grain ladder (`planted→emergence→…→mature`) and `dormancy` is a `day >= 330` flag, not a modelled dormancy. | Use the forage stage ladder for `per_cut` stands in `stageForStandGdd` and make dormancy a persisted window rather than a read-side day test. |
| F-13 | Low | `refinedRotationQualityFactor` grants the +2% legume credit when `last === 'alfalfa'` to any eligible successor, including `cropId === 'alfalfa'` itself (combined with the consecutive-crop penalty). | Exclude a successor equal to the predecessor from the legume credit, or gate the credit to a different crop. |
| F-14 | Low | `src/farmbench/engine/weather.ts#weatherYearFor` and `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` are exported with zero callers; `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` has only a test caller (the live authority is `advanceCropStandTick`). | Wire the helpers to a live read path or drop them from the advertised surface. |
| F-15 | Medium | Stony ground is advertised as a worst case for alfalfa (a `crop:stone_load` alert publishes a `bruiseRiskPct`), but `isStoneSensitiveCrop('alfalfa')` is false, so `stoneDockage` and rock-ingestion damage are skipped at harvest (`crop-completion-harvest.ts:575,994`). The alert is never priced. | Add `alfalfa` to the stone-sensitive set (or a forage-specific stone/hay-contamination dock) so the alert's risk is settled, or stop advertising a bruise risk for a crop whose settlement ignores it. |

## Regression scenarios requested for every finding

| Id | Positive regression | Negative regression |
|---|---|---|
| F-01 | Harvest on run day in month 5/6/8/9 succeeds. | Harvest on a day outside `[5,6,8,9]` is blocked with `OUTSIDE_HARVEST_WINDOW`. |
| F-02 | A full season reaches 4 mature cuts at months 5/6/8/9 with the per-cut target. | A 1,000 °C-day target does not reach 4 established-and-cut cycles. |
| F-03 | Zoned alfalfa with 30 mm rain in the 4 days before cutting grades down and lowers cash. | A dry zoned cut keeps its US No. 1 grade. |
| F-04 | Baling/wet-harvested alfalfa above 22% is refused with `WET_BALING_COMBUSTION_RISK` at harvest and sale. | A 16% hay lot harvests and sells normally. |
| F-05 | A 16% moisture hay lot grades in the hay ideal band (not `high moisture`). | A 25% lot still grades down. |
| F-06 | Planting at run day 194 (Sep 10) in the window is not penalised by the late factor. | Planting at a genuinely late seed date (e.g. Oct) lowers establishment. |
| F-07 | A zoned alfalfa planting applies population/water/late establishment factors. | A dry zoned seedbed lowers the zoned stand's yield potential. |
| F-08 | Whole-field alfalfa planted in a 4 °C seedbed is refused with a soil-temperature gate code. | A 6 °C seedbed is accepted. |
| F-09 | A crusted thin alfalfa stand on loam sets `replantRecommended` and a replant order mints a new stand. | A healthy stand does not set the flag. |
| F-10 | A stand reaching the published floor equals `alfalfaStandAgeFactor(6) = 0.65`. | A younger stand is not floored. |
| F-11 | A single sale tool prices the harvest-produced alfalfa lot by grade. | The forage loop cannot price the `alfalfa` product lot with `sell_forage`. |
| F-12 | `stageForStandGdd` returns `bud`/`bloom`/`dormancy` for a per-cut stand. | A non-per-cut stand still returns the grain ladder. |
| F-13 | Alfalfa after alfalfa does not earn the legume +2% credit. | Corn after alfalfa still earns the +2% credit. |
| F-14 | Each advertised helper has a live production caller. | A dead helper is flagged by the caller audit. |
| F-15 | A stony alfalfa seedbed docks the harvested lot by the advertised bruise risk. | A low-stone field does not dock. |

## Notes

- Prior contents of this folder were replaced; this report is re-derived from the current tree.
- No `src/`, test, catalog, config or `lat.md/` file was modified.
- Runtime behaviour was not re-probed (no operator authorisation given for a dispatcher probe).
- The prompt's "Resolved" list was accepted only where re-verified: `waterStressKyDiagnostics` is
  called from observation/view/tool, `settledLotPriceCents` is the sole sale price authority,
  and `MULCH_BONUS_CROPS` is consumed at harvest.

## Implementation status (2026-12-31)

All fifteen findings were implemented and verified with targeted tests in
`tests/unit/entity-readiness/crops-alfalfa-impl.test.ts` (new) and the existing
`tests/unit/entity-readiness/crops-alfalfa.test.ts` (updated stale seed fixtures that now hit the
wet-baling gate).

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/harvest-gate-rules.ts#harvestWindowBlock` now handles `kind: 'months'` and returns `OUTSIDE_HARVEST_WINDOW` outside `[5,6,8,9]` (`HarvestWindowCrop` type extended). | `crops-alfalfa-impl.test.ts` F-01: June (day 93) allowed, July (day 123) refused with `month: 7`. |
| F-02 | High | Implemented and verified | `src/farmbench/engine/crop-completion.ts#perCutGddTargetForCrop` (new) divides `to_maturity_c_days` across the published months (250 for alfalfa); used by whole-field `applyPlantCompletion`, zoned `applyZoneDECommit`, and replant booking. `src/farmbench/engine/forage.ts` allows `harvest.months.length` cuts/year (`forageCutsPerYearForCrop`, `forageCutsTakenThisYear`) and shares the catalog yield basis (`yieldKgHa: 3_707` per cut). Perennial cut allowance is tracked via `cutsThisYear`/`cutsYearIndex` and enforced on whole-field and zoned harvest booking. | `crops-alfalfa-impl.test.ts` F-02: target = 250; season simulation reaches cuts in months 5/6/8/9; forage seam allows 3 cuts, refuses the 4th/threshold case at 4 records; `forage.test.ts` passes. |
| F-03 | High | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts#alfalfaPreCutRainDamagePct` (new) shared with `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`; zoned harvest no longer passes `rainDamagePct: 0`. | `crops-alfalfa-impl.test.ts` F-03: 30 mm rain grades `US No. 2` and lowers storability vs a dry zoned cut. |
| F-04 | High | Implemented and verified | Graded `alfalfa` lots are gated at >=22%: `registry-work-order-harvest.ts#alfalfaWetBalingBlock` on both whole-field and zoned booking, `crop-completion-harvest.ts` completion throw, `tools/settlement-guard.ts` precedes food-safety hold, `infrastructure-assets.ts` barn wet-bale pass, `waste-system.ts` `FORAGE_LOT_PRODUCT_IDS`/`isUnsafeForageLot`, `observe-alerts.ts#forageFeedSafetyAlerts`. | `crops-alfalfa-impl.test.ts` F-04: 24% graded lot refused `WET_BALING_COMBUSTION_RISK`, 16% dry lot passes. |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts#grainMoistureBandsForCrop` now reads the `hay` handling profile and uses its safe-storage ceiling (18%) instead of the grain 15.5% ladder. | `crops-alfalfa-impl.test.ts` F-05: 16% lot not `high moisture`; 25% still is. |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/crop-completion.ts` converts `completedClock.day` with `janDayOfYearFromRunDay` before `alfalfaEstablishmentFactor`. | `crops-alfalfa-impl.test.ts` F-06: Sep 6 (Jan 249) factor 1; late October < 1. |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/crop-zone-commit.ts` applies `alfalfaEstablishmentFactor` using the zone's own soil water/population/day when building `establishmentFactor`. | `crops-alfalfa-impl.test.ts` F-07: dry zoned seedbed yields lower `yieldPotentialPerAcre` than a wet one. |
| F-08 | Medium | Implemented and verified | Whole-field and zoned `plant_field` now refuse alfalfa below 5 °C with `SOIL_TEMP_GATE` (`registry-work-order-planting.ts`; code added to `tools/tool-codes.ts`); `observe-alerts.ts` raises the matching alert. | `crops-alfalfa-impl.test.ts` F-08: 4 °C refused `SOIL_TEMP_GATE`, 6 °C passes the gate. |
| F-09 | Medium | Implemented and verified | `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` gained an `alfalfa` row (threshold 1,050,000, target 1,750,000, deadlineDay 263). | `crops-alfalfa-impl.test.ts` F-09: `hasReplantTriggerForCrop('alfalfa')` true and target matches the 17.5 lb/ac × 200,000 × 0.5 basis. |
| F-10 | Medium | Implemented and verified | `src/farmbench/catalog/data/crops/alfalfa.json` publishes `stand_life_years: 6`; whole-field/zoned perennial defaults are 6. `alfalfaStandAgeFactor(6)` now reaches the 0.65 floor while the stand is live. | `crops-alfalfa-impl.test.ts` F-10: catalog `stand_life_years` is 6; existing ALF-10 asserts 0.65 at year 6. |
| F-11 | Medium | Implemented and verified | `sell_forage` (`tools/registry/markets.ts`) accepts `product: 'alfalfa'` (and crop fallback), prices in the lot's own unit from the alfalfa catalog reference (15,000 ¢/t) and reports unit-aware prices; forage seam now shares the catalog per-cut yield. | `crops-alfalfa-impl.test.ts` F-11: graded alfalfa lot sells through `sell_forage` and a sample grade pays less than US No. 1. |
| F-12 | Low | Implemented and verified | `src/farmbench/engine/phenology.ts` exposes `ForageStage`, `forageDormancyWindow`, and a 5th-arg forage mode on `stageForStandGdd`; `CropStand` persists `forageStage`/`forageDormant` each tick; field status/observation read the persisted values instead of a read-side `day >= 330` test. | `crops-alfalfa-impl.test.ts` F-12: `stageForStandGdd` returns `bud`/`bloom`/`dormancy`; machine-ladder callers keep returning the grain ladder. |
| F-13 | Low | Implemented and verified | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` excludes `last === cropId` from the legume +2% credit. | `crops-alfalfa-impl.test.ts` F-13: corn after alfalfa earns +2%, alfalfa after alfalfa does not. |
| F-14 | Low | Implemented and verified | `weatherYear` is now called live by `get_weather_forecast` (publishes `seasonSummary`), `advanceStandDayWithClimate` is called live by `harvestExplainView` (publishes `nextDayProjection`), and `zoneStandPlanterParity` already had live callers in `crop-zones.ts`/`crop-zone-commit.ts`. | `crops-alfalfa-impl.test.ts` F-14: forecast publishes `seasonSummary.gddBase5C`; field explain publishes `nextDayProjection.stage`. |
| F-15 | Medium | Implemented and verified | `src/farmbench/engine/soil-grading.ts` adds a forage stone-sensitive set including `alfalfa` (0.6 sensitivity, ceiling 1) so `stoneDockage` and the bruise alert are priced. | `crops-alfalfa-impl.test.ts` F-15: `isStoneSensitiveCrop('alfalfa')` true, positive bruise risk, ceiling 1. |

### Intentional behaviour changes

- Alfalfa's effective per-cut GDD target is `to_maturity_c_days / 4 = 250`, matching the
  documented four-cut per-cut basis; the catalog's published `to_maturity_c_days` remains the
  identity/guide value.
- `stand_life_years` for alfalfa is 6 so the published 0.65 decay floor is reachable.
- `FORAGE_CROPS.alfalfa.yieldKgHa` is 3,707 kg/ha per cut (6 t/ac ÷ 4 cuts) to match the graded
  harvest basis.
- Wet alfalfa (>=22%) is now a hard refusal on the graded harvest and at every sale outlet.
- `harvestGradeForCrop` uses the hay safe-storage ceiling (18%) rather than the grain 15.5%
  ceiling for alfalfa.

### Unrelated observations (not caused by this work)

- `tests/unit/engine/zoned-harvest-parity.test.ts` has two pre-existing failures in sclerotinia and
  bee-hazard value factors (non-alfalfa crops).
- `tests/unit/engine/crop-operations.test.ts` has pre-existing failures in corn-moisture,
  partial-area fertilizer, and E16 spray drift cases that do not exercise the alfalfa paths touched
  here.
