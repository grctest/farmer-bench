# Findings and fixes - `sorghum`

All findings are **source-verified** against the current tree; none was runtime-probed (run rules forbid dispatcher probes, tests and live providers). Severity: Critical / High / Medium / Low. Every finding names an exact symbol fix and positive/negative regression scenarios.

## Ranked summary

| ID | Severity | Title |
|---|---|---|
| SG-01 | Medium | Three of the four advertised sorghum sale channels are absent from the market catalog |
| SG-02 | Medium | `seed-sorghum` integer-cent floor prices seed above maximum gross revenue |
| SG-03 | Medium | The 110 bu/ac catalog ceiling is a potential baseline, not a bound |
| SG-04 | Medium | Sorghum harvest window is advisory only |
| SG-05 | Medium | Zoned planting ignores soil class |
| SG-06 | Medium | Zoned planting skips seedbed and down-force establishment pricing |
| SG-07 | Medium | `ip_sorghum` has no `allowedCropIds`, so crop scope is vacuous |
| SG-08 | Low | Uptake baseline target (120 bu/ac) exceeds the catalog ceiling (110 bu/ac) |
| SG-09 | Low | `cropCoefficient` ignores `cropId` |
| SG-10 | Low | Prompt-named `advanceStandDayWithClimate` has no production caller |

---

## SG-01 - Medium - Three of the four advertised sorghum sale channels are absent from the market catalog

- **Where:** `src/farmbench/catalog/data/markets/markets.json` - only `spot_elevator.crop_ids` includes `sorghum`; `coop_contract`, `direct_csa` and `food_hub` do not.
- **Why it matters:** the persona's marketing loop ("best channel") collapses to the elevator spot plus contracts; three advertised outlets cannot be used.
- **Exact fix:** add `sorghum` to the three channel crop lists with a provisional provenance note, or correct the published guide/prompt to list only the elevator spot.
- **Positive regression:** `get_elevator_matrix`/channel status shows four sorghum outlets and a coop sorghum sale books.
- **Negative regression:** a channel that does not list the crop still refuses it with a specific code.

## SG-02 - Medium - `seed-sorghum` integer-cent floor prices seed above maximum gross revenue

- **Where:** `src/farmbench/catalog/data/products/seed.json` (`seed-sorghum` 1 cent/seed), consumed by `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` when a seed lot is present; default variety cost `src/farmbench/engine/varieties.ts#VARIETIES.sorghum-1300gdd.seedCostCentsPerAcre` 7,000.
- **Why it matters:** 70,000 seeds/ac x 1c = $700/ac versus 110 bu/ac x 450c = $495/ac. Buying the advertised seed product is a guaranteed loss at the ceiling.
- **Exact fix:** calibrate `seed-sorghum` to a realistic per-acre/bag price (or a `lb` unit with the 15,000 seeds/lb metadata) matching the variety band.
- **Positive regression:** seed for 40 acres costs far less than the $19,800 ceiling.
- **Negative regression:** a forged caller price is ignored; zero/negative is refused.

## SG-03 - Medium - The 110 bu/ac catalog ceiling is a potential baseline, not a bound

- **Where:** `src/farmbench/engine/yield.ts#yieldPotential` plus multipliers in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (`(1 + establishmentBonus)`, `seedbedFactor`, `managementZoneYieldFactor`, `varietyYieldFactor`); `src/farmbench/engine/crop-zones.ts#plantZone` (zone factor up to 2).
- **Why it matters:** the advertised ceiling can be exceeded.
- **Exact fix:** clamp realized per-acre yield to `crop.yield_ceiling.quantity` in `applyHarvestCompletion` and `harvestZone`, with a `ceilingClamped` flag.
- **Positive regression:** a fully bonused stand yields exactly 110 bu/ac.
- **Negative regression:** a stressed stand (quality 0.5) stays at 55 bu/ac.

## SG-04 - Medium - Sorghum harvest window is advisory only

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` gates `OUTSIDE_HARVEST_WINDOW` only for dry bean, sugar beet or `year_offset >= 1`; sorghum gets `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`.
- **Exact fix:** extend the date gate to all `date_range` crops with a documented override, or publish the window as advisory in `get_crop_guide` and tool data.
- **Positive regression:** a Nov 1 sorghum harvest returns `OUTSIDE_HARVEST_WINDOW` (or an explicit advisory field).
- **Negative regression:** an in-window harvest and a frost-override harvest still succeed.

## SG-05 - Medium - Zoned planting ignores soil class

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone` (lines 516, 559) hardcodes `soilClassMultiplier: 1`.
- **Exact fix:** resolve the zone's soil class from `field.zoneSoils[zone.id] ?? field.soilClass` and pass the multiplier.
- **Positive regression:** two zones of different classes get different sorghum potentials.
- **Negative regression:** a uniform field is unchanged.

## SG-06 - Medium - Zoned planting skips seedbed and down-force establishment pricing

- **Where:** `src/farmbench/engine/crop-interventions.ts#plantingSeedbedEstablishmentFactor`, `#downForceEstablishmentFactor` only called from `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`.
- **Exact fix:** compute and apply both in `plantZone`.
- **Positive regression:** a prepared seedbed adds the published 8% to zoned potential.
- **Negative regression:** an unprepared normal zone is unchanged.

## SG-07 - Medium - `ip_sorghum` has no `allowedCropIds`, so crop scope is vacuous

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.ip_sorghum` (no `allowedCropIds`), `#specialtyProgrammeAcceptsCrop` returns true when undefined; called at `src/farmbench/tools/registry/markets-specialty.ts` (line 1110).
- **Exact fix:** add `allowedCropIds: ['sorghum']` to `ip_sorghum` (and the analogous soybean/oats rows).
- **Positive regression:** a corn lot delivered under an `ip_sorghum` contract is refused with a specific code.
- **Negative regression:** a sorghum lot passes scope and is then judged by the SKU/isolation gates.

## SG-08 - Low - Uptake baseline target (120 bu/ac) exceeds the catalog ceiling (110 bu/ac)

- **Where:** `src/farmbench/engine/nutrient-demand.ts#UPTAKE_BASELINES.sorghum.targetYield` = 120 versus `sorghum.json` `yield_ceiling.quantity` = 110.
- **Why it matters:** at the ceiling the yield scale is 0.917; the ceiling and the biological demand basis disagree.
- **Exact fix:** set the baseline target to the catalog ceiling or document the gross-uptake reference.
- **Positive regression:** at 110 bu/ac uptake equals the published baseline.
- **Negative regression:** below-ceiling yields still scale down smoothly.

## SG-09 - Low - `cropCoefficient` ignores `cropId`

- **Where:** `src/farmbench/engine/weather.ts#cropCoefficient(cropId, stage)` returns `CROP_COEFFICIENT_STAGE_BANDS[stage]`.
- **Exact fix:** key the bands by crop group with the current table as fallback, or rename the parameter and document the neutral basis.
- **Positive regression:** sorghum can carry its own ETc band.
- **Negative regression:** an unknown crop keeps the current values.

## SG-10 - Low - Prompt-named `advanceStandDayWithClimate` has no production caller

- **Where:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (no non-test caller); live is `#advanceCropStandTick`.
- **Exact fix:** remove the dead exports or document the live symbol.
- **Positive regression:** docs and code name the same authority.
- **Negative regression:** no settlement changes (no caller).
