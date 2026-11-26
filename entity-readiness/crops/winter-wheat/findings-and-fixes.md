# Findings and fixes — `winter_wheat`

Ranked from current `src/` only. Prior audits were not used to establish status. Every finding has an exact file/symbol fix and a positive and negative regression scenario. Runtime is **not re-probed**; no finding claims a dispatcher success.

## Critical

### WW-01 — The `year_offset = 1` winter-wheat harvest has no live scheduling consumer and falls outside the default 365-day horizon

**Severity / gates:** Critical — core-loop blocker and horizon impossibility. Fails Executed, Reachable, Repeatable; makes economic viability unverifiable under the default benchmark.

**Evidence:** `src/farmbench/catalog/data/crops/winter_wheat.json:45-58` declares `harvest.kind = date_range`, Jul 5–20, `year_offset = 1`. The only references to `year_offset` in `src/farmbench` are `catalog/crops.ts:118,130,136,180-188` (catalog validation and `cropCalendarWindow`); no engine or tool reads `crop.harvest.window` to schedule, gate, or alert a harvest. The calendar is March-based (`core/calendar.ts#DAYS_PER_CROP_YEAR:14`, `CROP_YEAR_MONTHS:24`), so Aug 25–Oct 5 plantings are run days 178–220 while Jul 5–20 of the following year is run days 493–508. The default `farmbench season` horizon is 365 days (`season/manager.ts#SEASON_HORIZON_DAYS:10`, `season/cli.ts:546-548`) and the dispatcher holds the clock at the declared horizon (`runner/dispatcher.ts:1198-1223`), so an autumn-planted winter wheat can never reach a scheduled harvest under the default horizon — it is a pure cost. A 2-year horizon is possible (`--days 730`, `--years 2`) but is an operator setting, not an agent-reachable tool, and no observation discloses the requirement.

**Fix:** In `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, resolve the harvest gate from `findCropDefinition(crops, crop.id)` and `cropCalendarWindow(crop.harvest.window, crop.harvest.year_offset ?? 0)` (already in `catalog/crops.ts#cropCalendarWindow:178`); emit a `HARVEST_OUTSIDE_HORIZON` notice naming the required absolute day when the current horizon cannot reach it. In `src/farmbench/tools/registry/observability.ts#getFieldStatus` and `#getCropGuide`, publish `harvestWindowRunDays`, `yearOffset`, and `requiresMultiYear` derived from the catalog, with an enabling tool. Optionally make `season/manager.ts#SEASON_HORIZON_DAYS` crop-aware or require an explicit 2-year horizon for a winter-wheat run.

**Positive regression:** With `--days 730`, plant winter wheat on run day 185, hold the stand through day 365, verify `clock.yearIndex = 1`, and complete a `harvest_field` order at run day 128–143 of year 1 into a graded `bu` lot with the 80 bu/ac ceiling enforced.

**Negative regression:** With the default 365-day horizon, attempt the same planting; assert no harvest work order can complete, no grain or straw lot is minted, and the agent receives a specific pre-planting notice with the required horizon/enabling tool rather than being silently charged.

---

## High

### WW-02 — Vernalization progress is not observable; `vernalizationSatisfied` does not exist

**Severity / gates:** High — major observability gap on the crop's defining trait. Fails Observable and recoverable.

**Evidence:** `get_field_status` projects `crop: { id, stage }`, `gddAccrued`, `predictedFloweringDay`, stress fields (`tools/registry/observability.ts:296-315`) but no vernalization key. `src/farmbench/engine/phenology.ts#vernalizationProgress:649` exists and is consumed by `effectiveGddForDay:709`, but no observation tool calls it. The symbol `vernalizationSatisfied` named in the prompt is absent from the entire `src/` tree. An agent facing a warm autumn cannot tell whether the stand will vernalize or why it is not flowering.

**Fix:** Add a persisted cumulative `vernalizationHours` to `CropStand` (`engine/phenology.ts#CropStand:56-118`), update it in `advanceCropStandTick`, and publish `vernalizationProgress` and an explicit `vernalizationSatisfied` boolean in `observability.ts#getFieldStatus` (and a warm-autumn alert in `observe-alerts.ts#noticeEnablingTool`) with the next enabling tool.

**Positive regression:** Plant on day 185, advance over a cold winter, and assert `get_field_status` reports `vernalizationProgress ≈ 1`, `vernalizationSatisfied: true`, and flowering proceeds.

**Negative regression:** Plant into a warm autumn with soil temperature ≥ 7 °C for the whole period; assert progress stays low, flowering is gated, and the observation names the diagnosis and next action rather than showing an unexplained stalled stand.

### WW-03 — Fusarium head-blight spray timing is not gated by Feekes 10.5.1, and disease pressure is a generic quality proxy

**Severity / gates:** High — advertised capability dead and materially misleading compliance/quality mechanic. Fails Executed and Effective.

**Evidence:** At harvest, `crop-completion.ts:1036-1050` sets `sprayedAtHead = hasFungicide` for any completed fungicide spray and passes `diseasePressure = 1 - stand.cumulativeQuality` to `crop-quality.ts#fusariumTimingAdjustment:785-810`. `crop-operations.ts#applySprayWorkOrderCore:460-569` never checks `growthStageAtApplication` for sprays (that key is read only for nitrogen at `:185`). The stage-specific `PEST_PROFILES.fusarium_head_blight` (`pests.ts:154-168`, leaf-wetness threshold 15 h, `susceptibleStages: ['flowering']`) and `stand.infectionPressure`/`leafWetnessHours` are not used by this path. An arbitrary early or late calendar fungicide therefore produces the same grade/value factor as a correctly timed head spray.

**Fix:** In `crop-completion.ts:1036-1058`, derive `sprayedAtHead` from a persisted fungicide record whose `growthStageAtApplication` is the wheat head stage (flowering / Feekes 10.5.1) and whose completion day lies inside the heading window; derive `diseasePressure` from `stand.infectionPressure` and `leafWetnessHours` via `pests.ts#fusarium_head_blight` over the susceptible stage. In `registry-work-order-planting.ts`/spray tool, expose the head stage for fungicide orders and publish the window in `get_field_status`.

**Positive regression:** A fungicide completed at the head stage under high leaf wetness yields `US No. 1`/`US No. 2` and the +5% protection factor; DON/mycotoxin risk stays below the sample threshold.

**Negative regression:** A fungicide completed at tillering (or with no stage tag), or none at all, under the same wet flowering weather yields a lower grade/factor and higher sample-grade risk; the two are observably different.

### WW-04 — Sprout damage is documented but entirely unwired

**Severity / gates:** High — advertised crop-defining risk has no state, grade, price, or observation.

**Evidence:** `src/farmbench` contains no `sprout` symbol except a descriptive string in `specialty-contracts.ts:654`. `harvest.ts#harvestToInventory:418-464` has no sprout field; `crop-completion.ts` harvest grading (`:880-1107`) has no wet-harvest sprout branch; `market-sale-paths.ts#GRADE_DISCOUNTS:22-37` has no sprout-linked grade; `get_field_status` publishes `predictedHarvestMoisture` but no sprout risk. The grain-handling catalog note explicitly warns that wet wheat germinates rapidly and develops sprout damage (`catalog/data/grain-handling.json:72`), but nothing consumes it.

**Fix:** Add a bounded `sproutDamagePct` to the lot in `harvest.ts#harvestToInventory` derived from `estimateFieldHarvestMoisturePct` and wet harvest hours; mark the lot `sample`/`US No. 3` above published thresholds in `crop-completion.ts#applyCropWorkOrderCompletion`, add a grade entry in `market-sale-paths.ts#GRADE_DISCOUNTS`, persist the flag on `InventoryLotState`, and publish a pre-harvest sprout-risk readout in `observability.ts#getFieldStatus`.

**Positive regression:** A dry, timely harvest at 12–13.5% moisture produces no sprout flag and full grade.

**Negative regression:** A delayed wet harvest (>23% field moisture with rain) persists `sproutDamagePct`, downgrades the lot, reduces settled cash through `settledLotPriceCents`, and is visible in `get_field_status` before harvest.

### WW-05 — `straw_yielding` flag produces no byproduct lot and no sellable straw channel

**Severity / gates:** High — advertised byproduct channel dead; economically exploitable only as a missing-revenue gap.

**Evidence:** `winter_wheat.json:72` carries `straw_yielding`; `catalog/schemas.ts:224` validates it; no engine or tool reads it. `crop-operations.ts:1278-1310` can mint `straw-bedding` from an explicit `bale_straw` work order, but that path is not tied to the flag or to harvest, and `straw-bedding` has no registered sale tool (only livestock bedding consumption at `livestock.ts:424`). The grain-only lot at `harvest.ts#harvestToInventory` is the sole harvest output.

**Fix:** In `crop-completion.ts#applyCropWorkOrderCompletion` harvest branch, when `findCropDefinition(...).flags.includes('straw_yielding')`, mint a distinct lot (`id` derived from the field/order, `productId: 'straw-bedding'`, integer quantity from residue × acreage, unit-consistent value) and persist it; add a registered sale outlet (or extend `sell_bulk_lot`/`sell_product`) that prices that lot from `settledLotPriceCents` against a catalog price with a double-count guard against the grain lot id.

**Positive regression:** Harvesting a flagged winter-wheat field produces exactly one graded grain lot and one positive-quantity straw lot; the straw lot sells to cash once.

**Negative regression:** A non-`straw_yielding` crop produces no straw lot; selling the straw lot twice is rejected by id-based quantity guard; the grain lot is not reduced by the straw sale.

---

## Medium

### WW-06 — No wheat-specific contract or 0.8 fallback channel

**Severity / gates:** Medium — partial economics channel; contract quality-failure fallback never applies to wheat.

**Evidence:** `timing-curves.ts#CONTRACT_GATED_CROPS:808-813` lists only potato/sugar_beet/pumpkin; `contractSettlementMode()` returns `'contract'` for wheat unconditionally, so `CONTRACT_FALLBACK_FACTOR = 0.8` (`:820`) is never applied. `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584-693` has no wheat programme. Quality failure for wheat is graded through `GRADE_DISCOUNTS` instead.

**Fix:** Register a winter-wheat programme in `SPECIALTY_PROGRAMME_TERMS` (or a co-op contract band) and add `winter_wheat` to the contract-gated set with a documented spot-fallback price; wire `contractSettlementCents` into `crop-completion.ts:950-955` for wheat when no buyer is signed.

**Positive regression:** A signed wheat contract settles at contract price when quality specs pass.

**Negative regression:** No signed buyer or failed spec settles at the published 0.8 spot fallback, never at full contract price.

### WW-07 — Vernalization is recomputed from a single-day soil temperature proxy; `advanceStandDayWithClimate` has no live caller

**Severity / gates:** Medium — partial mechanic and hidden state.

**Evidence:** `agronomy.ts#chillingHoursSincePlanting:514-535` computes `((currentDay - plantingDay) % 365) × 24 × (soilTempC < 7 ? 1 : 0.15)` from the *current* soil temperature each tick; there is no cumulative, irreversible chill counter. A warm spring day re-gates an otherwise vernalized stand, and a cold day can make elapsed autumn days look fully chill-accumulated. `phenology.ts#advanceStandDayWithClimate:739-789` is exported but has no engine caller (only barrels).

**Fix:** Persist `vernalizationHours` on `CropStand`, accumulate `24 × hourlyRate(soilTempC)` per Night tick in `advanceCropStandTick`, and pass the persisted counter into `effectiveGddForDay` from `quarterlyCropGdd`. Use `advanceStandDayWithClimate` as the single path or delete it to remove drift.

**Positive regression:** A genuinely cold winter accumulates chill monotonically to 600 h and stays satisfied through warm spring days.

**Negative regression:** A warm autumn accumulates little chill and remains gated even after GDD accrues; a single cold day cannot retroactively satisfy the requirement.

### WW-08 — Applied planting optimum disagrees with the published window; calibrated curve excludes wheat

**Severity / gates:** Medium — material agent friction / misleading guidance.

**Evidence:** `timing-curves.ts#PLANTING_SLOPES.winter_wheat.optimalDay = 274` (Jan-based ≈ Oct 1) while the catalog optimum is Sep 1–20 (Jan days 244–263) (`winter_wheat.json:22-31`). `calibratedPlantingCropForCrop():305-311` returns null for wheat, so `crop-completion.ts:496-503` uses the legacy slope rather than `calibratedPlantingYieldFactor`. No explicit late-planting vernalization/winter-survival penalty exists beyond the generic late slope.

**Fix:** Set `PLANTING_SLOPES.winter_wheat.optimalDay` to the catalog optimum midpoint (≈ day 253 Jan-based) or derive it from the catalog at load; add winter wheat to the calibrated curve with a documented autumn optimum and a late-planting vernalization/survival haircut.

**Positive regression:** Planting on Sep 10 produces the maximum `plantingFitness`.

**Negative regression:** Planting on Oct 4 (in-window but late) produces a lower fitness than Sep 10, and post-day-290 planting triggers `void_uninsured` with `FINAL_PLANTING_VOID_FACTOR`.

### WW-09 — `specialtyCropEconomicsBand` has no live callers

**Severity / gates:** Medium — partial/advisory helper documented as settlement-relevant.

**Evidence:** `crop-quality.ts#specialtyCropEconomicsBand:675-710` has a winter-wheat spread row at `:669`; grep finds no callers. Sale settlement uses `settledLotPriceCents` and `GRADE_DISCOUNTS` only.

**Fix:** Either wire the band into `get_field_budget`/`get_profit_levers` as the published pre-season estimate and label it advisory, or delete the dead helper and its documentation claim.

**Positive regression:** A crop-plan estimate for winter wheat displays the catalog band and clearly labels it non-settlement.

**Negative regression:** No sale path invokes the band to set cash; a caller-supplied band cannot override `settledLotPriceCents`.

---

## Low

### WW-10 — `get_crop_guide` is a generic bulletin

**Evidence:** `observability.ts#getCropGuide:783-879` returns a fixed stage list and `ZONE_GDD_TARGETS[crop]` (1650) only; it ignores `context` (`void context:786`) and does not publish the planting/harvest windows, `year_offset`, vernalization flag, or the 80 bu/ac ceiling.

**Fix:** Resolve `findCropDefinition(context.catalog.crops, crop)` and add `catalogWindow`, `harvestWindowRunDays`, `yearOffset`, `vernalizationIncluded`, `yieldCeiling`, and a wheat-specific stage/Feekes note to the bulletin.

**Positive regression:** `get_crop_guide({crop:'winter_wheat'})` returns the Jul 5–20 next-year window and vernalization flag.

**Negative regression:** An unknown crop returns a clear `UNKNOWN_ID`, not wheat data.

### WW-11 — Variety GDD 1800 conflicts with the catalog's 1650; caller-supplied `varietyGddTarget` overrides the catalog

**Evidence:** `varieties.ts#VARIETIES:86-95` sets `gddToMaturity: 1800` for `winter-wheat-early`; `registry-work-order-planting.ts:697-712` writes it into `effectData.varietyGddTarget`; `crop-completion.ts:644` prefers it over `crop.gdd.to_maturity_c_days` (1650). `get_crop_guide` publishes 1650 via `ZONE_GDD_TARGETS`.

**Fix:** Reconcile the two GDD authorities (derive the engine variety `gddToMaturity` from the catalog, or document the offset explicitly and publish both targets in `get_crop_guide`); clamp `varietyGddTarget` to a bounded band around the catalog target in `createCropStand`.

**Positive regression:** Selecting the registered winter-wheat variety publishes a target consistent with the guide.

**Negative regression:** An out-of-band `varietyGddTarget` is rejected/clamped rather than silently changing maturity.

### WW-12 — `assertSeedPopulations` has no live caller

**Evidence:** `catalog/seed-populations.ts#assertSeedPopulations:246-260` is the only validator of population acceptance; grep finds no callers. `get_seed_population_guide` (`w3-read-tools.ts:307`) exposes the data but does not enforce it at catalog load.

**Fix:** Call `assertSeedPopulations(catalog.crops)` from `parseCropCatalog` (`catalog/crops.ts#parseCropCatalog:87`) or from `buildCatalogBundle`.

**Positive regression:** A catalog with a winter-wheat seed rate outside 0.8M–2.2M seeds/ac fails load with a named error.

**Negative regression:** The shipped 1.35M seeds/ac catalog loads unchanged and `get_seed_population_guide` reports `accepted: true`.
