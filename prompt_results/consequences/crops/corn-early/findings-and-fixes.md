# Findings and fixes — corn_early

Severity per the shared consequence contract: **Critical** = the crop's core
consequence is absent or value can be minted; **High** = a defining rule or
settlement path is bypassed; **Medium** = a real but narrower gap; **Low** =
advisory/format gap. Every finding is source-verified unless labelled otherwise.
Runtime was not re-probed.

Audit identity: seed 1, ruleset standard, observability full, livestock detail
herd, perturbation baseline, difficulty standard, stance pragmatist, 365-day
horizon (730 for rollover).

## Resolved since prior audit

The prior report in this folder is **historical** and was re-checked against
current source, not trusted.

| Prior id | Prior finding | Status now |
|---|---|---|
| F1 (High) | Unharvested hybrid writes no carry-over marker (`UNHARVESTED_HISTORY_MARKERS` pumpkin/dry bean only) | **Still open.** Current source still lists only `pumpkin` and `dry_bean` (`src/farmbench/engine/field-history.ts` lines 689–693). Re-raised as **F7** below. No implementing symbol resolved it. |
| F2 (Medium) | Frost-escape advantage is emergent, not a distinct mechanism | **Still open.** The only comparative disclosure is the per-stand `frostEscapeProjectionFor` read in `get_field_status` (`src/farmbench/tools/registry/observability.ts` lines 889–906); there is no corn-vs-corn_early comparison and no dedicated hybrid frost tolerance. The new **F1** shows the hardiness table actively inverts the expected advantage. |
| F3 (Low) | Documented alias collapse on handling and Ky (`grainHandlingCropIdFor`, `waterStressCropIdFor`) | **Still open by design.** Both aliases remain (`src/farmbench/engine/drying.ts` 424–426; `src/farmbench/engine/yield.ts` 226–250). No fix; retained as a verified note. |

No prior finding is resolved by a current symbol.

## F1 (High) — Frost hardiness is inverted between corn_early and corn

- **Where:** `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` lines 55–83
  (`corn_early: 2` at line 59; **no `corn` entry**). Consumers:
  `src/farmbench/engine/crop-kill-gates.ts#hardinessThresholdC` →
  `#evaluateCropKillGates`; `src/farmbench/engine/water-rights.ts#frostPlantingGate`
  via `FROST_TENDER_CROPS = Object.keys(FROST_CROP_HARDINESS_C)`; `#frostHarvestGate`.
- **Caller chain:** `plant_field` → `registry-work-order-planting.ts#plantingFrostAssessment`
  → `frostPlantingGate`; every agronomy tick → `evaluateCropKillGates` →
  `hardinessThresholdC(stand.cropId)`.
- **Persisted before/after:** before, a V6 `corn_early` stand and a V6 `corn`
  stand on the same field under a −1 °C frost. After the tick, `corn_early` gets
  `gradedFrostFactor = max(0, 1 − 3/2.2) = 0` → `killCause:'frost'`,
  `stage:'failed'`, `cumulativeQuality ≤ 0.02`; `corn` gets `1 − 1/2.2 = 0.545`
  and survives. At planting with a 1 °C forecast, `corn_early` returns
  `FROST_RISK` requiring an override while `corn` is not gated at all.
- **Ledger/NAV effect:** no ledger posting; the hybrid's future lot and growing
  NAV disappear, the field stays occupied by a failed stand, and replant seed is
  charged again.
- **Evidence class:** source-verified (table + shared gate arithmetic).
- **Exact fix:** add `corn: 2` to `FROST_CROP_HARDINESS_C` in the same
  tender-annual band as `corn_early`, or if the asymmetry is deliberate publish a
  corn-specific hardiness with a stated rationale and mark `corn_early`
  provisional in `FROST_HARDINESS_PROVISIONAL_CROP_IDS`. Do not leave an omission
  that makes the "early" hybrid more tender than the full-season crop.
- **Positive regression:** `plant_field` both crops on identical fields, tick the
  same −1 °C night at V6, assert `gradedFrostFactor` is equal and neither stand
  fails while the other survives.
- **Negative regression:** tick −5 °C at V6 and assert both stands are killed or
  heavily graded; the table change must not make corn frost-proof.

## F2 (High) — Zoned planting bypasses the calibrated corn_early window

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone` lines 493–499 prices
  `plantingDateYieldFactor` from `PLANTING_SLOPES`, while the design authority
  and whole-field path use `calibratedPlantingYieldFactor`
  (`src/farmbench/engine/crop-completion.ts` lines 850–855). Authority:
  `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.corn_early`
  lines 323–331, `#CalibratedPlantingCropId`, `#calibratedPlantingCropForCrop`
  lines 387–399.
- **Caller chain:** `plant_field` → `createZonedPlantingWorkOrder` →
  `scheduler/index.ts` zone completion → `crop-zone-commit.ts#applyZoneDECommit`
  → `plantZone`.
- **Persisted before/after:** plant on Jan day 130 (May 10). Before, the zone
  stand's `plantingFitness` uses the legacy slope: `1 − (130 − 115) × 0.012 =
  0.82`. Under the calibrated curve the late tier starts at 126, so the correct
  factor is `1 − 5 × 0.005 = 0.975`. The zone stand (and its `yieldPotentialPerAcre`)
  persists 18% lower than the published rule. Early planting is also harsher:
  day 110 gives legacy `1 − 5 × 0.004 = 0.98` versus calibrated `1.0`.
- **Ledger/NAV effect:** seed cost is unchanged; the harvested lot and NAV are
  understated for early planting and overstated for mid/late planting relative
  to the published tiers.
- **Evidence class:** source-verified.
- **Exact fix:** in `plantZone`, when `calibratedPlantingCropForCrop(cropId)` is
  non-null use `calibratedPlantingYieldFactor(calibratedCrop, janDayOfYearFromRunDay(day))`;
  only fall back to `plantingDateYieldFactor` for crops without a calibrated
  window.
- **Positive regression:** `plant_field` `corn_early` on the opening zoned field
  at Jan day 110 and 130; assert the persisted zone `plantingFitness` equals the
  calibrated factors 1.0 and 0.975.
- **Negative regression:** repeat for a crop with no calibrated window (e.g.
  `sunflower`) and assert the legacy slope is unchanged.

## F3 (High) — Zoned planting bypasses final-planting void and unharvested carry-over

- **Where:** `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`
  lines 845–868 applies `unharvestedCarryoverFitnessFactor` and
  `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR`; the zoned plant branch
  (`src/farmbench/engine/crop-zone-commit.ts` lines 780–1004) has no equivalent.
  `finalPlantingCoverage` has exactly one settlement caller (the whole-field
  completion), confirmed by source search.
- **Caller chain:** `plant_field` on any zoned field → `applyZoneDECommit`
  plant branch → `plantZone`.
- **Persisted before/after:** plant `corn_early` after Jan day 155 (June 4).
  Whole-field: `plantingFitness × 0.7`. Zoned: factor 1. A prior unharvested stand
  that would haircut a successor by up to 0.06 per marker (floor 0.82) also
  prices nothing on the zoned path.
- **Ledger/NAV effect:** later planting keeps a higher yield potential on the
  default path; the insurance final-planting claim and the rotation residue
  pressure are not priced.
- **Evidence class:** source-verified.
- **Exact fix:** compute the same `lateInsuranceFactor` and
  `unharvestedCarryoverFactor` in the zoned plant path and fold them into the
  single `seedQuality`/`yieldPotential` product (no second multiplier).
- **Positive regression:** plant at Jan day 160 on a zoned and an unzoned field;
  assert both zone and field stands carry the 0.7 late factor.
- **Negative regression:** plant at Jan day 120; assert factor 1 on both paths and
  no double multiplication when a variety is also named.

## F4 (High) — Zoned harvest omits corn/corn_early disease settlement

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`
  lines 468–511 handles only `winter_wheat`/`barley` and `dry_bean`/`sunflower`;
  the whole-field path has the corn/corn_early/soybean branch at
  `src/farmbench/engine/crop-completion-harvest.ts` lines 1189–1213 using
  `diseaseSeverityYieldFactor` and the persisted Gray leaf spot profile.
- **Caller chain:** `harvest_field` (zoned order) → `applyZoneDECommit` harvest
  → `settleZonedHarvest` → `harvestZone`.
- **Persisted before/after:** stand `infectionPressure = 0.8`. Whole-field:
  `diseaseFactor = 1 − 0.8 × 0.18 = 0.856`, grade `US No. 2` when the factor is
  below 0.92. Zoned: `diseaseValueFactor` stays 1 and the grade ceiling keeps
  only quality/sprout/bird/shatter. The minted lot's `valueCentsPerUnit` and
  grade differ between paths for the same stand.
- **Ledger/NAV effect:** the zoned lot is worth roughly 14% more than the same
  stand settled whole-field; NAV is overstated and the disease consequence is
  invisible on the default field shape.
- **Evidence class:** source-verified.
- **Exact fix:** add the same corn/corn_early/soybean disease branch to
  `settleZonedHarvest`, reusing `profileForCropState` with the persisted
  `settledPestProfileId` and `diseaseSeverityYieldFactor`.
- **Positive regression:** clone one stand with pressure 0.8, harvest one zone and
  one whole field; assert identical `valueFactor` and grade ceiling.
- **Negative regression:** pressure 0 → both factors 1 and no grade downgrade.

## F5 (High) — Run seed is not threaded into the primary zoned harvest

- **Where:** `src/farmbench/engine/scheduler/index.ts` line 1167 calls
  `applyZoneDECommit(deBase, committed, zoneId, completedClock, crops)` without
  the `seed` argument (signature at
  `src/farmbench/engine/crop-zone-commit.ts` lines 754–760). Inside,
  `settleZonedHarvest` calls `estimateHarvestMoisture(stand, profile, clock,
  input.seed, ...)`, and `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`
  lines 650–658 returns the catalog `typical_harvest_moisture_pct` whenever
  `seed === undefined`. Other calls in the same function use
  `dailyWeather(input.seed ?? 'farmbench', clock.day)`.
- **Caller chain:** `harvest_field` → zone completion → `applyZoneDECommit`
  (primary ZONE_COMPLETE path) → `settleZonedHarvest`.
- **Persisted before/after:** for a `corn_early` stand harvested at maturity,
  the lot moisture is the catalog typical value instead of the seeded
  drydown estimate; shatter and lodging are computed from `farmbench` weather,
  not the run's weather. Two runs with different seeds but the same day can mint
  the same moisture while the whole-field path differs.
- **Ledger/NAV effect:** drying fee, lot value and wet-holding clock are
  decoupled from the seeded run; the early hybrid's earlier maturity no longer
  lowers harvest moisture, erasing a major part of its economic rationale.
- **Evidence class:** source-verified (the missing argument and the early return
  are both in current source).
- **Exact fix:** thread `seed` from the scheduler context into every
  `applyZoneDECommit` call (line 1167 and line 2661) and pass it to
  `settleZonedHarvest`.
- **Positive regression:** harvest the same stand under two seeds with different
  weather; assert the zoned lot moisture equals the whole-field estimate for the
  same seed/stand and differs across seeds.
- **Negative regression:** replay one seed twice and assert byte-identical
  moisture; a caller-supplied seed argument is still ignored/echoed.

## F6 (Medium) — corn_early has no population replant trigger

- **Where:** `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS`
  lines 484–542 has `corn` but no `corn_early`; consumers
  `src/farmbench/engine/crop-zones.ts#cropWeatherStress` lines 1873–1898,
  `src/farmbench/tools/registry/observability.ts#get_replant_advice`
  lines 2731–2812, and the replant/crust alerts in `observe-alerts.ts`
  lines 1296–1327.
- **Caller chain:** agronomy tick → `cropWeatherStress`; agent read →
  `get_replant_advice`.
- **Persisted before/after:** planting a hybrid stand records no
  `targetPlantsPerAcre` (only caller target or canola get one), so
  `emergedPlantsPerAcre` is never stamped at planting. After heavy crusting,
  `crustLossFraction > 0` is recorded as telemetry but `crustEmergenceFactor`
  stays 1 (it needs `priorEmerged`), `replantRecommended` stays false, and
  `get_replant_advice` returns `cropId: null`, `targetPlantsPerAcre: null`.
- **Ledger/NAV effect:** the thin stand is carried at full stand factor or the
  crust loss is unpriced; the replant cost/benefit is invisible.
- **Evidence class:** source-verified.
- **Exact fix:** add a `corn_early` row to `REPLANT_TRIGGERS` (33,500 × 0.955
  target basis, same deadline as corn) or resolve `corn_early` to the `corn` row
  in `replantTargetForCrop`, `hasReplantTriggerForCrop` and `replantTriggered`.
- **Positive regression:** plant the hybrid, force a crust event above the
  threshold, assert `replantRecommended` true, a `crop:replant` alert with
  `get_replant_advice`, and a non-null target in the advice read.
- **Negative regression:** light rain, assert no replant alert and no crust
  emergence factor.

## F7 (Medium) — Unharvested corn_early writes no carry-over marker

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`
  lines 689–693 (pumpkin, dry_bean only); consumers
  `#unharvestedHistoryMarkers` 720–730, `#unharvestedCarryoverFitnessFactor`
  745–777; `src/farmbench/engine/scheduler/carry-over.ts#carryOverFieldMarkers`
  lines 30–62; `src/farmbench/engine/observe-alerts.ts` lines 1174–1191.
- **Caller chain:** plant without harvest → day 365 rollover → marker lookup at
  the next planting and in `environmentalReadinessAlerts`.
- **Persisted before/after:** field history holds a `corn_early` row with no
  `yieldPerAcre`; at rollover `unharvestedHistoryMarkers` returns `[]`,
  `unharvestedCarryoverFitnessFactor` returns 1, and no alert is emitted.
- **Ledger/NAV effect:** none directly; the standing crop remains in the growing
  NAV bucket while the successor pays no residue/pathogen haircut.
- **Evidence class:** source-verified.
- **Exact fix:** add `corn_early: 'unharvested_corn_early'` (and decide `corn`)
  to `UNHARVESTED_HISTORY_MARKERS`, **and** replace the alert's
  `marker === 'unharvested_pumpkin' ? 'pumpkin' : 'dry_bean'` ternary
  (`observe-alerts.ts` line 1177) with a marker-to-crop lookup, or a new marker
  would be mislabelled as dry bean.
- **Positive regression:** plant, never harvest, roll over, plant `corn_early`
  again; assert fitness 0.94 and an alert naming `corn_early`.
- **Negative regression:** harvest then roll over; assert no marker and fitness 1.

## F8 (Medium) — Continuous-corn penalty is missing on the zoned harvest path

- **Where:** `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre`
  lines 1189–1220 applies efficiency and spoilage but not
  `continuousCornFactorForHistory`; the whole-field path passes rotation into
  `harvestedYield` (`src/farmbench/engine/crop-completion-harvest.ts`
  lines 824–829; `src/farmbench/engine/yield.ts` lines 47–87).
- **Caller chain:** `harvest_field` → zoned commit → `harvestZone` →
  `zoneHarvestYieldPerAcre`. Rotation quality itself still reaches the stand's
  daily quality through agronomy's `managementQuality`
  (`refinedRotationQualityFactor`); what is missing here is the 5–15% harvest
  ceiling factor.
- **Persisted before/after:** a second consecutive corn/corn_early season keeps
  factor 1 on the zoned path instead of 0.95 (third 0.90, fourth+ 0.85).
- **Ledger/NAV effect:** the zoned lot carries 5–15% more bushels than the whole-field
  settlement of the same stand and history.
- **Evidence class:** source-verified.
- **Fix:** apply `continuousCornFactorForHistory(mergedHistory, cropId)` once in
  `zoneHarvestYieldPerAcre` or `harvestZone`.
- **Positive regression:** two consecutive hybrid seasons; zoned lot bushels are
  5% below the first season for the same stand.
- **Negative regression:** corn after soybean → factor 1.

## F9 (Medium) — Rotation pathogen groups split corn and corn_early

- **Where:** `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`
  lines 1652–1677 has no corn entry; `#rotationPathogenPressure` lines 1722–1749
  therefore counts only the same crop id. Contrast
  `src/farmbench/engine/yield.ts#consecutiveCornSeasons` lines 47–60, which
  counts `corn` and `corn_early` together.
- **Caller chain:** planting rotation quality (`plantingRotationQuality`),
  `refinedRotationQualityFactor` in agronomy, and harvest quality.
- **Persisted before/after:** `corn_early` after `corn` gets pathogen pressure 0
  (same as a clean break), while the continuous-corn yield factor treats it as
  year 2.
- **Ledger/NAV effect:** rotation pressure under-priced for the hybrid pair;
  `rotationInoculum` warning in the planting payload is 0.
- **Evidence class:** source-verified.
- **Fix:** add `corn: 'corn'` and `corn_early: 'corn'` to the host-group map so
  both ids share one group.
- **Positive regression:** corn then corn_early → `rotationPathogenPressure > 0`
  and a `rotation_interval_short` warning.
- **Negative regression:** corn after soybean → pressure unchanged.

## F10 (Medium) — Zoned harvest lot drops identity and harvest summary

- **Where:** `src/farmbench/engine/crop-zone-commit.ts` lines 1189–1240 copy
  grade/moisture/test weight/storage quality but not `varietyId` or
  `specialtyIdentity`, and never call `upsertHarvestSummary`; compare
  `src/farmbench/engine/harvest.ts` lines 937–961 and
  `src/farmbench/engine/crop-completion-harvest.ts` line 1707.
- **Caller chain:** zoned harvest → `harvestZone` lot → inventory.
- **Persisted before/after:** a `corn_early` lot harvested by zone has no
  persisted variety marker. `deriveIdentityRecord`
  (`markets-specialty.ts` lines 306–308) falls back to the seed-chain product id,
  so the `ip_corn` hybrid block (`specialty-contracts.ts` lines 1203–1211) can be
  evaded when the base `seed-corn` SKU was used. No harvest summary row exists
  for the year recap.
- **Ledger/NAV effect:** IP premium can be paid on identity evidence the lot does
  not carry; the recap understates revenue/cost for the hybrid.
- **Evidence class:** source-verified.
- **Fix:** stamp the planted variety/programme on the zone lot exactly as
  `harvestToInventory` does, and call `upsertHarvestSummary` with the
  `fieldId:cropId:yearIndex` key from the zoned settlement.
- **Positive regression:** zoned harvest with `seed-corn_early::corn_early_95rm`;
  assert `lot.specialtyIdentity.variety` includes `corn_early` and the `ip_corn`
  gate fails without an off-type sample.
- **Negative regression:** the same hybrid lot still sells spot at the shared corn
  quote, and a non-IP lot is unchanged.

## F11 (Medium) — The 55% disease rating does not reach harvest settlement

- **Where:** rating rows `src/farmbench/catalog/data/varieties/varieties.json`
  line 10 and `src/farmbench/engine/varieties.ts` line 49; the only settlement
  read is `src/farmbench/engine/crop-completion.ts#resolveVarietyTraits`
  lines 416–457 feeding `pestWeight` at line 1079. The zoned plant never calls
  `resolveVarietyTraits`, and the harvest disease factor
  (`diseaseSeverityYieldFactor`) is variety-independent.
- **Caller chain:** `plant_field` → `applyPlantCompletion` → sensitivity weights;
  `harvest_field` → disease factor.
- **Persisted before/after:** planting the 55-resistance SKU changes only the
  stand's pest sensitivity weight on the whole-field path
  (`1 − 0.3 × 0.55 = 0.835`); the harvest loss from `infectionPressure` is the
  same for 55% and 45% resistance.
- **Ledger/NAV effect:** the disease-resistance trade-off the hybrid is "bought
  at" does not change the disease bill it was meant to reduce.
- **Evidence class:** source-verified.
- **Fix:** thread the resolved resistance into the harvest disease factor
  (e.g., effective pressure `× (1 − resistance)`), or mark the rating
  advisory-only and stop presenting it as a priced trade-off.
- **Positive regression:** same pressure, higher resistance → strictly lower
  disease yield loss.
- **Negative regression:** pressure 0 → no difference between varieties.

## F12 (Low) — Harvest-window advisory is skipped on the zoned path

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts` returns the
  zoned result at lines 261–263 before `outsideCatalogWindowWarning` runs at
  lines 625–631.
- **Caller chain:** `harvest_field` on a zoned field.
- **Persisted before/after:** harvesting `corn_early` after Oct 15 returns no
  `outside_catalog_window:harvest:...` warning; the whole-field path returns it.
- **Ledger/NAV effect:** none directly; the advisory that would warn about the
  Oct 15 end is missing while shatter still accrues.
- **Evidence class:** source-verified.
- **Fix:** compute the same advisory for the booked crop after the zoned result
  and append it to `warnings`.
- **Positive regression:** harvest after Oct 15 → warning on both paths.
- **Negative regression:** harvest Sep 20 → no warning.

## Verified with no action

| Item | Evidence |
|---|---|
| 195 bu/ac ceiling is the hybrid's own, not corn's 220 | `corn_early.json`; `yield.ts#yieldPotential` callers |
| The 460¢/bu market quote is shared with corn by design | `markets.ts#marketCrop`; `scenario.ts` lines 643–651 |
| `storage_sensitive` flag mirrors `STORAGE_SENSITIVE_CROP_IDS` | `crops.ts#parseCropCatalog` lines 134–141 |
| `ip_corn` blocks a `corn_early` variety without an off-type sample | `specialty-contracts.ts` lines 1203–1211 |
| 33,500 seeds/ac sits inside the published 25,000–45,000 band | `seed-populations.ts` lines 121–126 |
| `corn_early` has its own RMA final-planting profile (day 155, APH 187.2) | `calibrated-finance.ts` lines 148–160 |
| `grainHandlingCropIdFor` and `waterStressCropIdFor` alias to corn by design | `drying.ts` 424–426; `yield.ts` 226–250 |
