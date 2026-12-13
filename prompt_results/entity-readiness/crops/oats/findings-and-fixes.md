# Findings and fixes - `oats`

All findings are **source-verified** against the current tree; none was runtime-probed (run rules forbid dispatcher probes, tests and live providers). Severity: Critical / High / Medium / Low. Every finding names an exact symbol fix and positive/negative regression scenarios.

## Ranked summary

| ID | Severity | Title |
|---|---|---|
| OA-01 | Medium | Advertised oats channels (co-op contract, direct CSA) are absent from the market catalog |
| OA-02 | Medium | Food-grade oats moisture/test-weight documents are never checked at settlement |
| OA-03 | Medium | The 90 bu/ac catalog ceiling is a potential baseline, not a bound |
| OA-04 | Medium | Oats harvest window is advisory only |
| OA-05 | Medium | Zoned planting ignores soil class |
| OA-06 | Medium | Zoned planting skips seedbed and down-force establishment pricing |
| OA-07 | Low | Final planting day (120) falls after the catalog planting window ends (Apr 25) |
| OA-08 | Low | `cropCoefficient` ignores `cropId` |
| OA-09 | Low | Prompt-named `advanceStandDayWithClimate` has no production caller |
| OA-10 | Low | Uptake baseline target (100 bu/ac) exceeds the catalog ceiling (90 bu/ac) |

---

## OA-01 - Medium - Advertised oats channels (co-op contract, direct CSA) are absent from the market catalog

- **Where:** `src/farmbench/catalog/data/markets/markets.json` - `coop_contract.crop_ids` and `direct_csa.crop_ids` do not include `oats`; `spot_elevator` and `food_hub` do.
- **Why it matters:** the prompt and the persona advertise four oats channels; two cannot be used, so the marketing decision space is thinner than described (and a `sell_direct`/co-op attempt for oats will fail).
- **Exact fix:** add `oats` to `coop_contract.crop_ids` and `direct_csa.crop_ids` (with a provisional provenance note), or correct the crop guide/prompt to publish only the available outlets.
- **Positive regression:** `get_elevator_matrix`/channel status shows four oats outlets and a coop sale of oats books.
- **Negative regression:** a channel that does not list the crop still refuses it with a specific code.

## OA-02 - Medium - Food-grade oats moisture/test-weight documents are never checked at settlement

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS.food_grade_oats` lists `moisture_record` and `test_weight_record` documents and premium 75c/bu; `#specialtyIdentityGates` only evaluates `approvedSku`, `isolation`, `cleanout`, `offType`, `refuge`, `audit`.
- **Why it matters:** a lot above the 16% severe gate or below the 32 lb/bu band can still collect the food-grade premium if the identity paperwork passes, contradicting the programme's own obligations and traps.
- **Exact fix:** add a moisture gate and a test-weight gate to the oats programme settlement (read the lot's persisted `moisturePct`/`testWeight`, not caller args), and refuse the premium with a specific code when absent or out of band.
- **Positive regression:** a 12.5% moisture, 34 lb/bu lot with complete documents earns 75c/bu; a 17% or 30 lb/bu lot earns 0 premium.
- **Negative regression:** the identity gates still reject missing cleanout/off-type evidence.

## OA-03 - Medium - The 90 bu/ac catalog ceiling is a potential baseline, not a bound

- **Where:** `src/farmbench/engine/yield.ts#yieldPotential` plus multipliers in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (`(1 + establishmentBonus)`, `seedbedFactor`, `managementZoneYieldFactor`, `varietyYieldFactor`); `src/farmbench/engine/crop-zones.ts#plantZone` (zone factor up to 2).
- **Why it matters:** the advertised ceiling can be exceeded.
- **Exact fix:** clamp realized per-acre yield to `crop.yield_ceiling.quantity` in `applyHarvestCompletion` and `harvestZone`, with a `ceilingClamped` report flag.
- **Positive regression:** a fully bonused stand yields exactly 90 bu/ac.
- **Negative regression:** a stressed stand (quality 0.5) stays at 45 bu/ac.

## OA-04 - Medium - Oats harvest window is advisory only

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` gates `OUTSIDE_HARVEST_WINDOW` only for dry bean, sugar beet or `year_offset >= 1`; oats gets `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`.
- **Why it matters:** the Jul 5-25 window and its early/late penalties are advertised but not enforced.
- **Exact fix:** extend the date gate to all `date_range` crops with a documented override, or publish the window as advisory in `get_crop_guide` and the tool data.
- **Positive regression:** a Jul 26 oats harvest returns `OUTSIDE_HARVEST_WINDOW` (or an explicit advisory field).
- **Negative regression:** an in-window harvest and a frost-override harvest still succeed.

## OA-05 - Medium - Zoned planting ignores soil class

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone` (lines 516, 559) hardcodes `soilClassMultiplier: 1`; the whole-field path reads `soilClassYieldMultiplier`.
- **Exact fix:** resolve the zone's soil class from `field.zoneSoils[zone.id] ?? field.soilClass` and pass the multiplier.
- **Positive regression:** two zones of different classes get different oats potentials.
- **Negative regression:** a uniform field is unchanged.

## OA-06 - Medium - Zoned planting skips seedbed and down-force establishment pricing

- **Where:** `src/farmbench/engine/crop-interventions.ts#plantingSeedbedEstablishmentFactor`, `#downForceEstablishmentFactor` only called from `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`.
- **Exact fix:** compute and apply both factors in `plantZone`.
- **Positive regression:** a prepared seedbed adds the published 8% to zoned potential.
- **Negative regression:** an unprepared normal zone is unchanged.

## OA-07 - Low - Final planting day (120) falls after the catalog planting window ends (Apr 25)

- **Where:** `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.oats` = 120 (Apr 30) versus `oats.json` planting window end Apr 25.
- **Why it matters:** Apr 26-30 is outside the published window but still insured; the calendars disagree.
- **Exact fix:** align the final planting day with the catalog window (or document the RMA-style late-planting grace).
- **Positive regression:** `get_crop_guide` shows one consistent last date.
- **Negative regression:** `finalPlantingCoverage` still voids after the chosen deadline.

## OA-08 - Low - `cropCoefficient` ignores `cropId`

- **Where:** `src/farmbench/engine/weather.ts#cropCoefficient(cropId, stage)` returns `CROP_COEFFICIENT_STAGE_BANDS[stage]`.
- **Exact fix:** key the bands by crop group with the current table as fallback, or rename the parameter and document the neutral basis.
- **Positive regression:** oats can carry its own ETc band.
- **Negative regression:** an unknown crop keeps the current values.

## OA-09 - Low - Prompt-named `advanceStandDayWithClimate` has no production caller

- **Where:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (no non-test caller); live is `#advanceCropStandTick`.
- **Exact fix:** remove the dead exports or document the live symbol.
- **Positive regression:** docs and code name the same authority.
- **Negative regression:** no settlement changes (no caller).

## OA-10 - Low - Uptake baseline target (100 bu/ac) exceeds the catalog ceiling (90 bu/ac)

- **Where:** `src/farmbench/engine/nutrient-demand.ts#UPTAKE_BASELINES.oats.targetYield` = 100 versus `oats.json` `yield_ceiling.quantity` = 90.
- **Why it matters:** at the ceiling the yield scale is 0.9; the advertised ceiling and the biological demand basis disagree.
- **Exact fix:** set the baseline target to the catalog ceiling (or document that it is a gross-uptake reference above the economic ceiling).
- **Positive regression:** at 90 bu/ac uptake equals the published baseline.
- **Negative regression:** below-ceiling yields still scale down smoothly.
