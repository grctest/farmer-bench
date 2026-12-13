# Findings and fixes - `soybean`

All findings are **source-verified** against the current tree; none was runtime-probed (run rules forbid dispatcher probes, tests and live providers). Severity: Critical / High / Medium / Low. Every finding names an exact symbol fix and a positive/negative regression scenario.

## Ranked summary

| ID | Severity | Title |
|---|---|---|
| SBA-01 | High | `seed-soybean` integer-cent floor prices seed above maximum gross revenue |
| SBA-02 | Medium | Soybean N fixation is never suppressed by abundant soil N |
| SBA-03 | Medium | The 70 bu/ac catalog ceiling is a potential baseline, not a bound |
| SBA-04 | Medium | Zoned harvest omits the calibrated soybean shatter rule |
| SBA-05 | Medium | Soybean harvest window is advisory only |
| SBA-06 | Medium | High-oleic soybean premium has identity gates but no oil/composition test |
| SBA-07 | Medium | Soybean programmes have no `allowedCropIds`, so crop scope is vacuous |
| SBA-08 | Low | Published variety GDD targets are clamped away from the guide value |
| SBA-09 | Low | `cropCoefficient` ignores `cropId`; one ET band table for every crop |
| SBA-10 | Low | Prompt-named `advanceStandDayWithClimate` has no production caller |
| SBA-11 | Medium | Zoned planting ignores soil class (`soilClassMultiplier: 1`) |
| SBA-12 | Low | Soybean field drydown rate is not calibrated |
| SBA-13 | Medium | Zoned planting skips seedbed and down-force establishment pricing |

---

## SBA-01 - High - `seed-soybean` integer-cent floor prices seed above maximum gross revenue

- **Where:** `src/farmbench/catalog/data/products/seed.json:38-52` (`seed-soybean` base_price 1 cent per seed), consumed by `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` when a seed lot is present, versus `src/farmbench/engine/crop-valuation.ts#provisionalCropSeedCostCents` (10% of gross) and `src/farmbench/engine/varieties.ts#VARIETIES` (`soybean-2.0mg` 6,200c/ac, `soybean-2.8mg` 6,600c/ac).
- **Why it matters:** 140,000 seeds/ac x 1c = 1,400c/ac = $1,400/ac versus a 70 bu/ac x 1,150c ceiling of $805/ac. Buying the advertised seed product and planting it guarantees a loss even at the ceiling; the notes call it a "provisional $0.01/seed floor".
- **Exact fix:** replace the per-seed integer floor with a calibrated per-acre or per-bag seed price in `seed.json` (e.g. soybean seed at the variety band), or floor the unit at a fraction of a cent only if the ledger supports sub-cent units via a per-lot total; alternatively price `seed-soybean` as `lb` using the 2,800 seeds/lb metadata so a valid agronomic rate has a sane cents value.
- **Positive regression:** order 140,000 seeds/ac for 40 ac and assert total seed cost is below the ceiling gross ($32,200).
- **Negative regression:** a forged caller price on the seed order is still ignored and the catalog price is used; a zero/negative price is refused.

## SBA-02 - Medium - Soybean N fixation is never suppressed by abundant soil N

- **Where:** `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` (lines 539-549) requires `baseline.returnsToOrganicPoolAtTermination === true` before suppressing fixation by soil N; `UPTAKE_BASELINES.soybean` sets `includesBiologicalNitrogenFixation` and a 0.6 fraction but not `returnsToOrganicPoolAtTermination`. Live caller: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (line 247).
- **Why it matters:** the documented "legumes fix less when plant-available N is abundant" behaviour is unreachable for soybean, so heavy N never suppresses nodulation and N sufficiency is over-credited.
- **Exact fix:** gate suppression on `baseline.includesBiologicalNitrogenFixation === true` (and a legume crop id), dropping the `returnsToOrganicPoolAtTermination` requirement, or add `suppressesFixationAtHighSoilN: true` to the soybean baseline and read that.
- **Positive regression:** with soil N 60 kg/ha fixation is 0.6; at 180 kg/ha it falls toward 0 (e.g. <= 0.3) and N sufficiency uses the reduced fixation.
- **Negative regression:** corn (no fixation baseline) is unchanged; cover mix keeps its existing 0.3 fraction and suppression behaviour.

## SBA-03 - Medium - The 70 bu/ac catalog ceiling is a potential baseline, not a bound

- **Where:** `src/farmbench/engine/yield.ts#yieldPotential` uses `catalogMaxYield` as a base; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` multiplies by `seedbedFactor`, `(1 + establishmentBonus)` (up to 1.05), `managementZoneYieldFactor` and `varietyYieldFactor`; `src/farmbench/engine/crop-zones.ts#plantZone` multiplies by a zone factor up to 2 and a variety factor. No final clamp to `crop.yield_ceiling.quantity`.
- **Why it matters:** the prompt's "70 bu/ac ceiling must bound the lot" and the advertised catalog maximum are not enforced; a good seedbed, mulch/roll bonuses and a high zone potential can exceed it.
- **Exact fix:** clamp realized per-acre yield to `crop.yield_ceiling.quantity` inside `applyHarvestCompletion` and `harvestZone` (after all multipliers), and surface `ceilingClamped` in the harvest report.
- **Positive regression:** a maxed-out stand with prepared seedbed, mulch, roll and 100% zone potential yields exactly 70 bu/ac.
- **Negative regression:** a stressed stand (quality 0.5) is unchanged at 35 bu/ac; no bonus is silently removed.

## SBA-04 - Medium - Zoned harvest omits the calibrated soybean shatter rule

- **Where:** whole field `src/farmbench/engine/crop-completion-harvest.ts` (lines 589-603) calls `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`; zoned `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` and `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre` have no shatter term.
- **Why it matters:** the same late dry harvest loses bushels whole-field but not per zone, and the single spatial mode is zoned.
- **Exact fix:** compute the calibrated shatter factor in `settleZonedHarvest` from `soybeanShatterBushelsPerAcre(moisturePct)` and pass it into `zoneHarvestYieldPerAcre` (or fold it into `fieldLossPct`) exactly as the whole-field path does.
- **Positive regression:** at 8% moisture a zoned soybean harvest loses the same share as the whole-field harvest on the same stand.
- **Negative regression:** at >= 11% moisture both paths are unchanged; non-soybean zone harvests are unaffected.

## SBA-05 - Medium - Soybean harvest window is advisory only

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts` gates `OUTSIDE_HARVEST_WINDOW` only for `dry_bean`, `sugar_beet` or `year_offset >= 1`; soybean gets `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`.
- **Why it matters:** the Sep 25 - Nov 15 window and its penalties are advertised but not enforced; an early or late soybean harvest is free apart from maturity/trafficability/frost/moisture.
- **Exact fix:** either extend the gate to all `date_range` crops with a documented override, or explicitly publish the window as advisory in `get_crop_guide` and the tool data. The latter is a documentation fix; the former is a behaviour fix.
- **Positive regression:** harvesting soybean on Nov 16 returns `OUTSIDE_HARVEST_WINDOW` (or an explicit `advisory: true` field) with `enablingTool`.
- **Negative regression:** an in-window harvest and a frost-override harvest still succeed.

## SBA-06 - Medium - High-oleic soybean premium has identity gates but no oil/composition test

- **Where:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` and `#SPECIALTY_PROGRAMME_TERMS` (`high_oleic_soybean`, 75c/bu); settlement `src/farmbench/tools/registry/markets-specialty.ts` (lines 1352-1413).
- **Why it matters:** the premium is advertised for a high-oleic/food-grade product but a commodity lot with the right paperwork earns it; the obligations mention a quality test that is never read.
- **Exact fix:** stamp an oil/oleic/protein measurement on the lot (sample or harvest report) and add a `compositionMet` gate to `SpecialtyIdentityGates` for `high_oleic_soybean`; refuse the premium when absent or out of band.
- **Positive regression:** a lot with oleic acid >= the published threshold earns 75c/bu; a commodity lot with complete paperwork but no measurement earns 0 premium.
- **Negative regression:** `ip_soybean` (non-GMO identity only) still settles on its existing gates.

## SBA-07 - Medium - Soybean programmes have no `allowedCropIds`, so crop scope is vacuous

- **Where:** `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeAcceptsCrop` returns true when `allowedCropIds` is undefined; only `food_grade_dry_bean` and flower programmes declare it. Called at `src/farmbench/tools/registry/markets-specialty.ts` (line 1110).
- **Why it matters:** the crop-scope guard cannot reject a mismatched crop for `ip_soybean`/`high_oleic_soybean`.
- **Exact fix:** add `allowedCropIds: ['soybean']` to both soybean programme rows (and the analogous oats/sorghum rows), or default `allowedCropIds` from the programme's crop family.
- **Positive regression:** a corn lot delivered under a `high_oleic_soybean` contract is refused with a specific code.
- **Negative regression:** a soybean lot passes scope and is then judged by the SKU/isolation gates.

## SBA-08 - Low - Published variety GDD targets are clamped away from the guide value

- **Where:** `src/farmbench/engine/crop-completion.ts#VARIETY_GDD_TARGET_BAND_FRACTION` (0.1) and `#clampVarietyGddTarget`; guide publishes `src/farmbench/engine/varieties.ts#VARIETIES.soybean-2.8mg.gddToMaturity` 1,450.
- **Why it matters:** the 2.8 MG variety settles at 1,320 C-days, not the published 1,450; an agent planning with the guide is wrong by 130 GDD.
- **Exact fix:** make the catalog `to_maturity_c_days` the variant center (or publish the clamp in `get_crop_guide` per variety).
- **Positive regression:** the variety's effective target equals its published value or the guide shows the clamped value.
- **Negative regression:** a caller-supplied absurd target (e.g. 10) is still clamped to the band.

## SBA-09 - Low - `cropCoefficient` ignores `cropId`; one ET band table for every crop

- **Where:** `src/farmbench/engine/weather.ts#cropCoefficient(cropId, stage)` returns `CROP_COEFFICIENT_STAGE_BANDS[stage]` and never reads `cropId`.
- **Why it matters:** the signature advertises a crop-specific coefficient but every crop shares the same stage values, so ET demand cannot reflect soybean's own water-use profile.
- **Exact fix:** key `CROP_COEFFICIENT_STAGE_BANDS` by crop group (e.g. `soybean: { ... }`) with the current table as fallback, or rename the parameter to `_cropId` and document the neutral basis.
- **Positive regression:** a crop-specific table changes soybean ETc while corn keeps its legacy values.
- **Negative regression:** an unknown crop falls back to the current neutral band.

## SBA-10 - Low - Prompt-named `advanceStandDayWithClimate` has no production caller

- **Where:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (no call sites outside the module); live authority is `#advanceCropStandTick`.
- **Why it matters:** audit and caller confusion; a helper without a caller is not an implemented loop.
- **Exact fix:** delete or clearly mark the dead exports, or migrate the live callers to it if it is the intended authority.
- **Positive regression:** the documented symbol and the live symbol are the same.
- **Negative regression:** removing it does not change any settlement path (it has no caller).

## SBA-11 - Medium - Zoned planting ignores soil class (`soilClassMultiplier: 1`)

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone` lines 516 and 559 pass `soilClassMultiplier: 1` into `yieldPotential`/`createCropStand`; whole-field `applyPlantCompletion` reads `soilClassYieldMultiplier(field.soilClass)`.
- **Why it matters:** in the default zoned mode a soybean on poor or excellent ground is priced as if all ground were equal.
- **Exact fix:** resolve the zone's soil class (from `field.zoneSoils[zone.id]` or the field default) and pass that multiplier in `plantZone`.
- **Positive regression:** a clay-loam zone and a sandy zone planted the same day have different soybean yield potential matching the whole-field multipliers.
- **Negative regression:** a field with no zone soil override keeps the field-level class.

## SBA-12 - Low - Soybean field drydown rate is not calibrated

- **Where:** `src/farmbench/engine/harvest-moisture.ts#calibratedFieldDrydownRate` returns undefined unless the crop is corn/corn_early; `src/farmbench/engine/calibrated-weather.ts#calibratedDrydownRatePctPerDay` accepts only `'corn'`; `CALIBRATED_DRYDOWN.soybean` has EMC and shatter terms only.
- **Why it matters:** the prompt asks for the calibrated drydown/EMC model; the EMC half is live, the drydown half is the catalog midpoint x VPD for soybean.
- **Exact fix:** add soybean drydown bands to `CALIBRATED_DRYDOWN` and widen `calibratedDrydownRatePctPerDay` to the soybean key.
- **Positive regression:** a hot, high-VPD soybean drydown finishes faster than a cool humid one by the calibrated band.
- **Negative regression:** corn's calibrated rate is unchanged.

## SBA-13 - Medium - Zoned planting skips seedbed and down-force establishment pricing

- **Where:** `src/farmbench/engine/crop-interventions.ts#plantingSeedbedEstablishmentFactor` and `#downForceEstablishmentFactor` are called only from `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line 1009); `plantZone` has no equivalent.
- **Why it matters:** the default zoned path cannot earn the prepared-seedbed bonus nor lose stand from bad down-force, so management practice is display-only there.
- **Exact fix:** compute the seedbed/down-force factors from the zone's persisted seedbed state and down-force arguments in `plantZone` and multiply the zone potential.
- **Positive regression:** a prepared seedbed raises zoned soybean potential by the published 8%; a 10 psi down-force on saturated soil lowers it.
- **Negative regression:** an unprepared, normal down-force zone is unchanged.
