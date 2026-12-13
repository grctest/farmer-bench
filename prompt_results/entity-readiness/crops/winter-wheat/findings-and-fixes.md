# Findings and fixes - `winter_wheat`

All findings are **source-verified** against the current tree; none was runtime-probed (run rules forbid dispatcher probes, tests and live providers). Severity: Critical / High / Medium / Low. Every finding names an exact symbol fix and positive/negative regression scenarios.

## Ranked summary

| ID | Severity | Title |
|---|---|---|
| WW-01 | Critical | `year_offset: 1` harvest unreachable in the default 365-day horizon while planting is allowed |
| WW-02 | High | `seed-winter_wheat` integer-cent floor prices seed 28x above maximum gross revenue |
| WW-03 | High | Whole-field harvest window end ordinal omits the 365-day year offset |
| WW-04 | Medium | Zoned winter-wheat harvest ignores the catalog harvest window |
| WW-05 | Medium | The 80 bu/ac catalog ceiling is a potential baseline, not a bound |
| WW-06 | Medium | No winter-wheat Fusarium spray window/alert |
| WW-07 | Medium | No protein/milling grade for winter wheat |
| WW-08 | Medium | Zoned planting ignores soil class |
| WW-09 | Medium | Zoned planting skips seedbed and down-force establishment pricing |
| WW-10 | Low | `cropCoefficient` ignores `cropId` |
| WW-11 | Low | Prompt-named `advanceStandDayWithClimate` has no production caller |
| WW-12 | Low | Harvest refusal names `end_day` as the enabling tool |
| WW-13 | Low | No Feekes-scale marker persisted for the Fusarium decision |

---

## WW-01 - Critical - `year_offset: 1` harvest unreachable in the default 365-day horizon while planting is allowed

- **Where:** `src/farmbench/catalog/data/crops/winter_wheat.json` (`harvest.year_offset: 1`), `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS.winter_wheat` (730), `src/farmbench/tools/registry-work-order-planting.ts` (lines 1665-1701 allow planting and disclose `requiresMultiYear`).
- **Why it matters:** a fixed-seed 365-day run can plant, fertilize, spray and grow winter wheat but can never harvest it (run days 492-507), so the entity cannot reach terminal state in the default benchmark and committed capital is stranded. The prompt explicitly calls a source-derived horizon proof a valid Critical finding.
- **Exact fix:** either (a) default the winter-wheat scenario to a 730-day horizon (`season --days 730`) in the scenario/run config, or (b) make `createPlantingWorkOrder` refuse winter wheat when `requiredHarvestHorizonDays(crop.id, yearOffset) > horizonDays` unless the caller passes an explicit `acceptMultiYear` acknowledgement, with the enabling tool named. Publish the same decision in `get_crop_guide`.
- **Positive regression:** a 730-day run plants winter wheat in year 0 and harvests it in year 1 within Jul 5-20.
- **Negative regression:** a 365-day run returns a specific refusal (or an explicit acknowledged warning) at planting, and no seed cost is posted.

## WW-02 - High - `seed-winter_wheat` integer-cent floor prices seed 28x above maximum gross revenue

- **Where:** `src/farmbench/catalog/data/products/seed.json` (`seed-winter_wheat` 1 cent/seed), consumed at `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` when a seed lot is present; default variety cost `src/farmbench/engine/varieties.ts#VARIETIES.winter-wheat-early.seedCostCentsPerAcre` 3,800.
- **Why it matters:** 1,350,000 seeds/ac x 1c = $13,500/ac versus 80 bu/ac x 600c = $480/ac. Any agent that buys the advertised seed product loses catastrophically.
- **Exact fix:** calibrate `seed-winter_wheat` to a realistic per-acre or per-bag price (or a `lb` unit with the 14,000 seeds/lb metadata), matching the catalog variety band; keep the integer-cent ledger by pricing a lot total.
- **Positive regression:** buying seed for 40 acres costs far less than the $19,200 ceiling revenue.
- **Negative regression:** a forged caller price is ignored and a zero/negative price is refused.

## WW-03 - High - Whole-field harvest window end ordinal omits the 365-day year offset

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (lines 332-341):
  `startOrdinal = yearOffset >= 1 ? 365 + window.startDay : window.startDay` but `endOrdinal = window.endDay`; the test is `absoluteDay < startOrdinal || absoluteDay > endOrdinal`.
- **Why it matters:** in year 1 `absoluteDay` is 366-730 while `endOrdinal` is ~142 (Jul 20 run day), so the condition is always `outside` - even on the correct date. The whole-field winter-wheat harvest can never pass the window gate, regardless of horizon.
- **Exact fix:** compute `endOrdinal = yearOffset >= 1 ? 365 + window.endDay : window.endDay` (and keep the start/end on the same basis), or compare `state.clock.day` against the window and `state.clock.yearIndex` against `plantingYear + yearOffset` explicitly.
- **Positive regression:** in a 730-day run a harvest on year 1, Jul 10 passes and books.
- **Negative regression:** a harvest on year 1, Jul 25 (window end + 5) still returns `OUTSIDE_HARVEST_WINDOW`, and a year-0 dry-bean harvest keeps its existing gate.

## WW-04 - Medium - Zoned winter-wheat harvest ignores the catalog harvest window

- **Where:** `src/farmbench/engine/crop-zones.ts#isZoneHarvestReady` (lines 908-919) returns `isZoneMature(zone)`; `createZonedHarvestWorkOrder` has no `OUTSIDE_HARVEST_WINDOW` check.
- **Why it matters:** the zoned path (the default in the single mode) lets winter wheat be harvested any time after maturity, including before Jul 5 or after Jul 20 in year 1, while the whole-field path refuses.
- **Exact fix:** add the same catalog-window check (with the corrected year-offset ordinal from WW-03) to `createZonedHarvestWorkOrder`/`planHarvestFanout`, or move the window check into the shared harvest planning helper used by both.
- **Positive regression:** zoned and whole-field harvests return the same window verdict on the same day.
- **Negative regression:** a soybean zone harvest (window advisory) is unchanged by the winter-wheat gate.

## WW-05 - Medium - The 80 bu/ac catalog ceiling is a potential baseline, not a bound

- **Where:** `src/farmbench/engine/yield.ts#yieldPotential` plus multipliers in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (`(1 + establishmentBonus)`, `seedbedFactor`, `managementZoneYieldFactor`, `varietyYieldFactor`); `src/farmbench/engine/crop-zones.ts#plantZone` (zone factor up to 2).
- **Why it matters:** the advertised ceiling can be exceeded.
- **Exact fix:** clamp realized per-acre yield to `crop.yield_ceiling.quantity` in `applyHarvestCompletion` and `harvestZone`, and report a `ceilingClamped` flag.
- **Positive regression:** a fully bonused stand yields exactly 80 bu/ac.
- **Negative regression:** a stressed stand (quality 0.5) stays at 40 bu/ac.

## WW-06 - Medium - No winter-wheat Fusarium spray window/alert

- **Where:** `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (dry_bean, barley, potato only), `#cropSprayWindowFor`, `#cropSprayWindowAlert`.
- **Why it matters:** Feekes 10.5.1 timing is the key Fusarium decision and it is only priced after the fact at harvest (`fungicideSprayedAtHead`/`fusariumTimingAdjustment`). The agent receives no in-season window/deadline alert.
- **Exact fix:** add a `winter_wheat` rule bound to the `fusarium_head_blight` profile with the head-emergence window (`startsBeforeFloweringDays`/`endsAfterFloweringDays`), so `cropSprayWindowAlert` fires like barley's.
- **Positive regression:** a winter wheat stand near heading with disease pressure raises a `spray_field` alert with a deadline.
- **Negative regression:** outside the window, no alert is raised.

## WW-07 - Medium - No protein/milling grade for winter wheat

- **Where:** `src/farmbench/engine/crop-quality.ts` grade paths and `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` read protein only through the malting-barley branch (`maltingProteinPct` from `field.proteinInputs`); no winter-wheat protein term exists.
- **Why it matters:** the prompt advertises grades sensitive to protein. A high-protein milling wheat and a low-protein lot settle identically.
- **Exact fix:** add a winter-wheat protein measurement to the harvest report and a `winter_wheat` grade/premium band in `settledLotPriceCents` (with a published acceptance band), analogous to malting barley.
- **Positive regression:** a 13% protein wheat earns the milling premium and an 8% lot is discounted.
- **Negative regression:** barley's 9-12.5% malting band is unchanged.

## WW-08 - Medium - Zoned planting ignores soil class

- **Where:** `src/farmbench/engine/crop-zones.ts#plantZone` (lines 516, 559) hardcodes `soilClassMultiplier: 1`; whole-field path reads `soilClassYieldMultiplier(field.soilClass)`.
- **Why it matters:** the default zoned mode prices all ground as equal.
- **Exact fix:** resolve the zone's soil class from `field.zoneSoils[zone.id] ?? field.soilClass` and pass the multiplier.
- **Positive Regression:** two zones with different classes get different potentials.
- **Negative regression:** a uniform field is unchanged.

## WW-09 - Medium - Zoned planting skips seedbed and down-force establishment pricing

- **Where:** `src/farmbench/engine/crop-interventions.ts#plantingSeedbedEstablishmentFactor`, `#downForceEstablishmentFactor` only called from `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line 1009).
- **Why it matters:** management practice is display-only on the default zoned path.
- **Exact fix:** compute and apply both factors in `plantZone`.
- **Positive regression:** a prepared seedbed adds the published 8% to zoned potential.
- **Negative regression:** an unprepared normal zone is unchanged.

## WW-10 - Low - `cropCoefficient` ignores `cropId`

- **Where:** `src/farmbench/engine/weather.ts#cropCoefficient(cropId, stage)` returns `CROP_COEFFICIENT_STAGE_BANDS[stage]`.
- **Why it matters:** the signature promises a crop-specific coefficient but every crop shares one table.
- **Exact fix:** key the bands by crop group with the current table as fallback, or rename the parameter and document the neutral basis.
- **Positive regression:** winter wheat can carry its own ETc band.
- **Negative regression:** an unknown crop falls back to the current values.

## WW-11 - Low - Prompt-named `advanceStandDayWithClimate` has no production caller

- **Where:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (no non-test caller); live is `#advanceCropStandTick`.
- **Exact fix:** remove the dead exports or document the live symbol.
- **Positive regression:** docs and code name the same authority.
- **Negative regression:** no settlement changes (no caller).

## WW-12 - Low - Harvest refusal names `end_day` as the enabling tool

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts` (`enablingTool: 'end_day'` in the `OUTSIDE_HARVEST_WINDOW` payload) versus `src/farmbench/tools/registry/observability.ts#getCropGuide` (`enablingTool: 'season --days 730'`).
- **Why it matters:** `end_day` advances a day inside the current run; it cannot extend the horizon, so the advice is not actionable.
- **Exact fix:** report the horizon-extension tool (or a multi-year scenario note) when the reason is a year-offset horizon, and `end_day` only for an in-horizon window miss.
- **Positive regression:** the refusal names a tool that can actually enable the harvest.
- **Negative regression:** an in-horizon dry-bean window miss still says `end_day`.

## WW-13 - Low - No Feekes-scale marker persisted for the Fusarium decision

- **Where:** `src/farmbench/engine/phenology.ts#CropStand` / `src/farmbench/engine/observe.ts#FieldObservation` carry no Feekes field; `fungicideSprayedAtHead` uses `predictedFloweringDay`.
- **Why it matters:** the prompt's Feekes 10.5.1 contract is represented only by the predicted flowering day, so an agent cannot see the Feekes stage it is being graded against.
- **Exact fix:** derive and publish a Feekes marker (or an explicit `anthesisProjectedDay`) in the stand observation and use it for the spray window.
- **Positive regression:** the observation and the harvest timing adjustment read the same marker.
- **Negative regression:** the current predictedFloweringDay logic remains as fallback.
