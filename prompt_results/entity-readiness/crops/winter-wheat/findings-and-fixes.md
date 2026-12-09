# Findings and fixes - winter wheat

Severity legend: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Prior IDs are preserved where they still apply (`WW-01`, `WW-04`). New IDs use `WW-C`, `WW-H`, `WW-M`, `WW-L` prefixes.

---

## WW-C01 - Zoned winter-wheat stands never vernalize and are harvested on raw GDD

- **Severity:** Critical
- **Location:** `src/farmbench/engine/crop-zones.ts:653-693` (`advanceZoneTick`), `src/farmbench/engine/crop-zones.ts:704-708` (`isZoneMature`), `src/farmbench/engine/agronomy.ts:2103-2113` (`advanceAllZones`), stand creation `src/farmbench/engine/crop-zones.ts:504-545`.
- **What the prompt/lat docs claim:** winter wheat is the only crop with `vernalization = TRUE`; an un-vernalized stand must not flower merely because GDD accrued; `stageForStandGdd` is the current stage authority (`lat.md/crops.md`, prompt Stage 4/7).
- **What current source does:** zone planting stamps `vernalizationIncluded: true` but initializes zero chill hours. `advanceZoneTick` calls `gddForDay` and `advanceCropStandTick` with no `vernalizationHoursDelta`, no vernalization GDD scaling and no photoperiod. Because `stageForStandGdd` caps an unsatisfied vernalization stand at `vegetative`, the zone stage never matures - but `isZoneMature` treats `gddAccrued >= 0.95 * gddTarget` as harvest-ready, so harvest is allowed anyway. The shipped opening field always has zones (`src/farmbench/engine/scenario.ts:418-440`, `736-744`), and planting/harvest dispatch to the zoned path whenever zones exist (`src/farmbench/tools/registry-work-order-planting.ts:745`, `src/farmbench/tools/registry-work-order-harvest.ts:262-264`), so this is the live path.
- **Why it matters:** the defining trait of the crop is bypassed on the only shipped field; an un-vernalized stand can be harvested, and the stage/quality ladder never reaches maturity.
- **Exact fix:** in `advanceZoneTick`, credit chill per Night tick (`vernalizationHoursDelta: 24 * (soilTempC < CHILLING_SOIL_TEMP_C ? 1 : 0.15)`) and compute GDD through `effectiveGddForDay` (vernalization x photoperiod x solar) as `quarterlyCropGdd` does; make `isZoneMature` require `stand.stage === 'mature'` (or a harvest-ready stage) when `stand.vernalizationIncluded === true`.
- **Positive regression:** zone-planted winter wheat in autumn does not report harvest-ready while its stage is `vegetative` and its chill hours are below 600; after a cold winter the zone reaches `mature` and the July window.
- **Negative regression:** a zone-planted corn stand still matures and harvests on its unchanged GDD path.
- Re-verified: `crop-zones.ts:653-693` (`advanceZoneTick` passes plain `gddForDay` and no `vernalizationHoursDelta`), `:704-708` (`isZoneMature` accepts `gddAccrued >= 0.95*gddTarget`), `:528` (zone stand stamped `vernalizationIncluded: true` for winter wheat) (source-verified).

---

## WW-C02 - Zoned harvest settlement bypasses winter-wheat moisture, sprout, Fusarium, combine, straw and nutrient machinery

- **Severity:** Critical
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:433-580` (harvest case), `src/farmbench/engine/crop-zones.ts:991-1200` (`harvestZone`), `src/farmbench/engine/scheduler/index.ts:2450-2495` (whole-field completion skipped on zoned fields).
- **What the prompt/lat docs claim:** a harvest produces a graded lot with 18-23% field moisture, 16% severe gate, 60 lb/bu, sprout damage, Feekes/Fusarium factor, combine loss and straw byproduct; `applyCropWorkOrderCompletion`/`harvestToInventory` are the settlement path (`lat.md/crop-operations.md`).
- **What current source does:** `applyZoneDECommit` calls `harvestZone` with only field/zone/day/year and a reference price. `harvestZone` sets `moisturePct = input.moisturePct ?? null` (`crop-zones.ts:1089`), defaults `daysDelayed = 0`, `combineLossPct = 0`, no sprout/DON/Fusarium, no straw lot, no `settleCropNutrientsAtHarvest`, no contract fallback and no `storageQuality` for grain. The whole-field `applyHarvestCompletion` is deliberately skipped on zoned fields.
- **Why it matters:** the crop's entire post-harvest risk and quality surface - the thing this entity audit is about - is unreachable in the shipped scenario. A wet harvest, a bad combine setting and a well-timed fungicide all settle identically on zones.
- **Exact fix:** factor the whole-field harvest settlement into a shared helper that takes a stand and returns lot fields (moisture, grade, sprout, DON, combine loss, contract factor, storage quality, straw, nutrient export), and call it from the zoned commit path with per-zone stand/acres; mint the straw lot per harvested zone or aggregate it once per order.
- **Positive regression:** a zone harvest at 22% moisture produces a lot with `moisturePct: 22` and a wet-holding clock, is capped at sample at sale, and mints a straw lot; a zone harvest with a mis-set combine prices rotor loss.
- **Negative regression:** a dry, well-set zone harvest at 12.5% keeps US No. 1 with no sprout marking, and its lot value equals the reference price.
- Re-verified: `crop-zone-commit.ts:488-500` (no `moisturePct`, `combineLossPct`, `testWeight` or nutrient settlement passed); `crop-zones.ts:1071-1155` (`moisturePct ?? null`, `combineLossPct ?? 0`, grain test-weight default, no straw branch); `scheduler/index.ts` dispatches zoned D/E orders to `applyZoneDECommit` (source-verified). Same shared root cause as sunflower/canola/soybean.

---

## WW-01 - `year_offset: 1` harvest falls outside the default one-year horizon

- **Severity:** Critical (prior ID, still present)
- **Location:** `src/farmbench/catalog/data/crops/winter_wheat.json` (`harvest.year_offset: 1`), `src/farmbench/engine/run-config.ts:103-115` (`HARVEST_HORIZON_REQUIREMENTS`), `src/farmbench/season/manager.ts:9` (`SEASON_HORIZON_DAYS = 365`), `src/farmbench/tools/registry-work-order-harvest.ts:305-370`.
- **What the prompt claims:** an autumn planting with a next-summer harvest must be schedulable across the Day-365 boundary; the prompt records WW-01 as remaining Critical and "require 730 days".
- **What current source does:** the harvest window is absolute run days 492-507 (`cropCalendarWindow(Jul 5-20, offset 1)`). A 365-day season ends first. The engine now discloses `requiredHorizonDays: 730`, `horizonDays`, `yearOffset` and `requiresMultiYear` from planting, harvest booking and `get_crop_guide`, and refuses a year-one harvest with `OUTSIDE_HARVEST_WINDOW`. `--days`/`--years` accept 730, so the span is representable when the operator chooses it - but the default remains 365.
- **Why it matters:** the benchmark's default configuration cannot run the crop end to end; costs land in year one and revenue in year two.
- **Exact fix:** make the season default horizon crop-aware (or ship a winter-wheat scenario with `days: 730` in `SCENARIOS`), and keep the 730-day disclosure. Optionally add an opening standing-wheat scenario for single-year audits.
- **Positive regression:** `season --days 730` with an autumn wheat planting reaches the year-two harvest and the grain sale.
- **Negative regression:** a corn-only 365-day season is byte-identical to today.
- Re-verified: `winter_wheat.json:45-58` (`year_offset: 1`), `run-config.ts:103-115` (`winter_wheat: 730`), `season/manager.ts:9` (`SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR`) (source-verified).

---

## WW-H01 - Winter wheat cannot be insured, so the day-290 prevented-planting path is unreachable

- **Severity:** High
- **Location:** `src/farmbench/engine/calibrated-finance.ts:134-210` (`RMA_CROP_PROFILES` lacks `winter_wheat`), `src/farmbench/tools/registry/insurance.ts:233-248` (`UNSUPPORTED_CROP`), `613` (`claim_prevented_planting` refusal), `src/farmbench/engine/timing-curves.ts:957` (`finalPlantingDayForCrop` = 290).
- **What the prompt claims:** insurance prevented-planting paths use the day-290 calendar for winter wheat.
- **What current source does:** `enroll_insurance` rejects any crop not in `RMA_CROP_PROFILES`; winter wheat is absent. No policy can exist, so `claim_prevented_planting` can never run for it, even though the planting tool publishes a day-290 deadline and the FSA tables include wheat.
- **Why it matters:** a major advertised risk-management path is dead, and the day-290 deadline only voids a coverage that cannot be bought.
- **Exact fix:** add a `winter_wheat` RMA profile in `src/farmbench/engine/calibrated-finance.ts` (final planting day 290, provisional price/APH/premium) and derive its final day from the same `FINAL_PLANTING_DAYS` authority to avoid two literals.
- **Positive regression:** `enroll_insurance {crop: "winter_wheat"}` creates a policy whose `finalPlantingDay` is 290, and a prevented-planting event can be claimed.
- **Negative regression:** an unsupported crop still returns `UNSUPPORTED_CROP` with the allowed list.

---

## WW-H02 - Zone winter-wheat stands are invisible to `get_field_status`/`get_observation`

- **Severity:** High
- **Location:** `src/farmbench/tools/registry/observability.ts:640` (`emergedPlantsPerAcre`), `675-687` (predicted flowering), `943-947` (crop stage), `989-1052` (vernalization), `src/farmbench/engine/observe-views.ts:538-570`, `721-745`, `2488-2490`.
- **What the prompt claims:** `get_field_status` publishes population, stage, vernalization progress, predicted flowering, water/nitrogen stress and the next enabling tool, and a missing observation is a real finding.
- **What current source does:** every one of those readouts reads `field.cropStand`. On the shipped field the stand lives on zones, so field status reports `crop: null` and no vernalization; the zone summary only carries `zoneId/acres/cropId/yieldPotentialPct` (`observability.ts:511-517`).
- **Why it matters:** an agent cannot see that its winter wheat has not vernalized or is approaching boot-anthesis drought - the exact decisions the crop requires.
- **Exact fix:** publish per-zone stand rows (stage, GDD, chill hours/progress, predicted flowering, stress) in the `get_field_status` zone summary and fold `field.zones[].cropStand` into the `vernalization` array in `observe-views.ts`.
- **Positive regression:** after zone planting, `get_field_status` shows zone stage and vernalization progress; `get_observation` lists a vernalization readout per zone stand.
- **Negative regression:** a field with no zones returns the identical payload.

---

## WW-H03 - No Fusarium spray-window alert for winter wheat

- **Severity:** High
- **Location:** `src/farmbench/engine/pests.ts:1250-1292` (`CROP_SPRAY_WINDOWS` has `dry_bean`, `barley`, `potato`), alert caller `src/farmbench/engine/observe-alerts.ts:1292`.
- **What the prompt claims:** the Feekes 10.5.1 Fusarium spray window is live and its timing changes infection/mycotoxin outcome.
- **What current source does:** the harvest settlement prices head timing for both wheat and barley (`src/farmbench/engine/crop-completion-harvest.ts:938-978`), and the guide carries a wheat note, but the alert that tells the agent the window is open exists only for barley (and dry bean/potato). A winter-wheat head-blight window never raises an alert.
- **Why it matters:** the agent is told at harvest that a head spray mattered, but gets no timely observation during the one-week window.
- **Exact fix:** add a `winter_wheat` row to `CROP_SPRAY_WINDOWS` (`profileId: 'fusarium_head_blight'`, 7 days before/after flowering, action pressure 0.16).
- **Positive regression:** at flowering with infection pressure >= 0.16 inside the window, `get_field_status`/observation raises a `spray_field` alert for winter wheat.
- **Negative regression:** outside the window or below pressure no alert appears; barley/dry-bean/potato alerts are unchanged.

---

## WW-H04 - Straw byproduct has no sale channel and its once-only income stamp has no writer

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:343-354` (straw lot), `src/farmbench/engine/market-sale-paths.ts:34`, `245-253` (`STRAW_INCOME_POST_KEY`, `strawIncomeOnceKey`, `strawIncomeAlreadyPosted`), `632` (stamp read), channel table `src/farmbench/catalog/data/markets/markets.json`.
- **What the prompt claims:** any straw byproduct is registered as a distinct sellable lot, and any straw sale settles from persisted truth without double-counting the grain lot.
- **What current source does:** the harvest mints `L-<order>-STRAW` (`straw-bedding`, kg, valued at the bedding price), but no market channel lists `straw-bedding`, so `sell_spot` finds no quote and returns `INVALID_SALE`; `sell_product` routes it into the livestock-product path (available only with livestock). `strawIncomeOnceKey`/`strawIncomeAlreadyPosted` have no callers, so `incomePostedStamp` is never set to `STRAW_INCOME_POST_KEY`. The only live use of straw is livestock bedding consumption (`src/farmbench/engine/livestock.ts:460-480`).
- **Why it matters:** `straw_yielding` is advertised as a byproduct channel but produces an unsellable lot; the anti-double-count guard is dead code.
- **Exact fix:** either register a bedding/straw buyer channel and stamp `incomePostedStamp = STRAW_INCOME_POST_KEY` on the first straw sale, or explicitly document bedding-only use and delete the once-key helpers; mint the straw lot on the zoned path too.
- **Positive regression:** a straw lot can be sold once; a second sale is refused by the stamp.
- **Negative regression:** selling the grain lot is unaffected, and a lot with no straw posts no straw income.

---

## WW-H05 - Zoned harvest booking bypasses the catalog harvest window

- **Severity:** High
- **Location:** `src/farmbench/tools/registry-work-order-harvest.ts:262-264` (dispatch), `305-370` (whole-field gate), `679-830` (`createZonedHarvestWorkOrder` - no date gate).
- **What the prompt claims:** the Jul 5-20 `year_offset = 1` harvest window is enforced and prices early/late harvest.
- **What current source does:** when a field has zones, `createZonedHarvestWorkOrder` runs before the date-window block and never checks it. A mature zone stand can be harvested as soon as `isZoneMature` is true, in any month and any year, with no `OUTSIDE_HARVEST_WINDOW`.
- **Why it matters:** the timing discipline that defines a winter wheat season does not apply on the shipped field; early harvest avoids the delay/shatter pricing entirely.
- **Exact fix:** move the year-offset window check into a shared helper and call it from both whole-field and zoned booking (and from `harvestZone` completion).
- **Positive regression:** a zoned year-one harvest before absolute day 492 returns `OUTSIDE_HARVEST_WINDOW` with `requiredHorizonDays: 730`.
- **Negative regression:** an in-window zone harvest books normally; a crop without a date window is unchanged.

---

## WW-H06 - Zoned planting bypasses final-planting coverage and its 0.7 void factor

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-completion.ts:836-841` (`finalPlantingCoverage`, whole-field), `src/farmbench/engine/crop-zone-commit.ts:217-430` (zone plant; no coverage call), `src/farmbench/engine/timing-curves.ts:1019-1032`.
- **What the prompt claims:** `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` are live and a post-deadline planting voids coverage.
- **What current source does:** the zone path never calls `finalPlantingCoverage`; the whole-field path does. On the shipped zoned field a wheat planting after the day-290 deadline carries no fitness penalty and no uninsured marker.
- **Why it matters:** the late-planting guard path cannot fail safely on the live path, and the agent gets no signal that coverage was voided.
- **Exact fix:** apply the same coverage factor in the zone commit (or in `plantZone`'s `plantingFitness`), and add the `past_final_planting` warning to the zone booking data.
- **Positive regression:** a zone planting after Jan day 290 records a 0.7 fitness factor and an `uninsured` warning.
- **Negative regression:** an on-time zone planting is unchanged.

---

## WW-M01 - Wheat Fusarium DON risk is never persisted on the lot

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:973-978` (`donRiskPct`/`fusariumRejected` only for barley), `src/farmbench/engine/crop-quality.ts:2256-2352` (`cropQualityRefusal` has dry_bean and barley branches only).
- **What the prompt claims:** a humid grain-fill creates DON concerns, and mycotoxin pushes a damp lot toward sample grade.
- **What current source does:** winter wheat receives the `fusariumTimingAdjustment` grade/value factor but no `donRiskPct`, so `mycotoxinRiskIndex` at sale reads only moisture and wet hours; there is no wheat DON refusal.
- **Why it matters:** the Fusarium-to-mycotoxin-to-price path for wheat is only a grade haircut, not the persisted toxin evidence the prompt describes.
- **Exact fix:** compute and persist `donRiskPct` for winter wheat from `diseasePressure` (as barley does) and add a wheat DON branch to `cropQualityRefusal`.
- **Positive regression:** an unsprayed, high-pressure wheat lot carries `donRiskPct > 0` and is capped at sample at every outlet.
- **Negative regression:** a sprayed, dry wheat lot keeps its earned grade with no DON field.

---

## WW-M02 - `sign_forward_contract` is published as an enabling tool but is not registered

- **Severity:** Medium
- **Location:** `src/farmbench/engine/market-sale-paths.ts:111`, `src/farmbench/tools/registry/observability.ts:814`, `1936`.
- **What the prompt/lat docs claim:** contract fallback guidance points to a real next tool.
- **What current source does:** the registered contract tool is `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:401`); no tool or alias named `sign_forward_contract` exists (`findTool` at `src/farmbench/tools/registry.ts:688-696`).
- **Why it matters:** an agent following the hint calls a nonexistent tool; enabling-tool integrity cannot be satisfied.
- **Exact fix:** replace every `sign_forward_contract` hint with `sign_marketing_contract` (or register an alias in `ENV_ALIAS_TOOLS`).
- **Positive regression:** the published hint resolves through `findTool` and the coverage report passes.
- **Negative regression:** no other hint changes.

---

## WW-M03 - `harvestWindowRunDays` publishes an un-offset start with an offset end

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/observability.ts:1012-1052`.
- **What the prompt claims:** the year-offset harvest is discoverable as a coherent window.
- **What current source does:** `cropCalendarWindow(window, 1)` offsets only the end day (`src/farmbench/catalog/crops.ts:269-281`), so the published object is `{startDay: 127, endDay: 507}` while `yearOffset: 1` and the harvest gate uses absolute `492-507`. The start reads as if it were 380 days before the end.
- **Why it matters:** a planning agent can mis-time the combine; the window is the central winter-wheat fact.
- **Exact fix:** publish `startAbsoluteDay = yearOffset*365 + startDay` and `endAbsoluteDay` (or offset the start in the view) and keep the raw calendar fields separately.
- **Positive regression:** winter wheat reads a 492-507 absolute window; negative: a year-0 crop reads an un-offset window identical to today

---

## WW-M04 - No winter-wheat replant trigger and the 0.85 final stand is not applied to wheat

- **Severity:** Medium
- **Location:** `src/farmbench/engine/timing-curves.ts:522-594` (`REPLANT_TRIGGERS`, `replantTargetForCrop`, `hasReplantTriggerForCrop`), `src/farmbench/engine/crop-completion.ts:1005-1010` (`finalStandFraction` applied only for canola).
- **What the prompt claims:** 1.35M seeds/ac with a 0.85 final-stand fraction, and a replant work order that produces a new stand when a stand is thin.
- **What current source does:** `replantRecommended` is always false for wheat because no trigger exists; the 0.85 fraction only feeds the advisory population band (and canola yield). A crusted wheat stand gets `crustLossPct` telemetry but no replant advice or target population.
- **Why it matters:** the agent must notice the loss itself; the recovery path is undisclosed.
- **Exact fix:** add a `winter_wheat` row to `REPLANT_TRIGGERS` derived from 1.35M x 0.85 and apply `typical_final_stand_fraction` to the wheat yield ceiling (or target population).
- **Positive regression:** a crusted autumn stand below the threshold before the deadline sets `replantRecommended` and the replant economics.
- **Negative regression:** a full stand is unchanged and no other crop's trigger moves.

---

## WW-M05 - Combined water/N stress and next enabling tool are published for sorghum only

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/observability.ts:872-901`.
- **What the prompt claims:** field status publishes water/nitrogen stress and the next enabling tool for the audited crop.
- **What current source does:** the `waterStress`/`nitrogenStress`/`nextEnablingTool` block is inside `field.cropStand?.cropId === 'sorghum'`. Winter wheat gets only the generic Ky diagnostics (`904-920`), not the stress indices or next tool.
- **Why it matters:** an agent cannot tell whether to irrigate or fertilize from the primary field read.
- **Exact fix:** generalize the block to any cropped field (using the crop's N baseline) or add winter wheat explicitly.
- **Positive regression:** winter wheat field status includes `waterStress`, `nitrogenStress` and `nextEnablingTool`.
- **Negative regression:** sorghum output is byte-identical.

---

## WW-M06 - No winter-survival/heave exposure and a permanently "hardened" frost gate

- **Severity:** Medium
- **Location:** `src/farmbench/engine/agronomy.ts:407-413` (`hardinessThresholdC`), `834-845` (`frostKillGate` passes `winterWheat` as `hardened`), `src/farmbench/tools/registry/observability.ts:854-866` (frost projection only).
- **What the prompt claims:** frost-heave/winterkill exposure is visible because the crop overwinters.
- **What current source does:** there is no frost-heave model anywhere in `src/`. The frost-kill slope is always the 12 C "hardened" slope for winter wheat, even at autumn emergence, and no stand-level winter-survival or heave-risk field is published.
- **Why it matters:** a warm-autumn or freeze-thaw failure cannot be diagnosed from the tools.
- **Exact fix:** gate `hardened` on accumulated chill/stage, add a freeze-thaw heave risk derived from soil temperature cycles and stand age, and publish a `winterSurvival` readout in field status.
- **Positive regression:** a thin, unvernalized stand shows elevated winter-kill risk; a fully vernalized stand shows low risk.
- **Negative regression:** summer crops keep the tender slope.

---

## WW-M07 - Planting succeeds without seed inventory via a provisional seed expense

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry-work-order-planting.ts:392-462` (`resolveSeedInventory` returns null consumption when stock is short), `464-540` (`postPlantingSeedExpense` posts `provisionalCropSeedCostCents`), tool description `src/farmbench/tools/registry/field-work.ts:273-290` ("seed must be in inventory").
- **What the prompt claims:** a real planting consumes seed.
- **What current source does:** with no matching seed lot, the plant order still settles and posts a 10%-of-gross provisional seed cost (source `provisional`), contradicting the description. Winter wheat seed (`seed-winter_wheat`, 1 cent/seed) would otherwise cost 1.35M cents per acre.
- **Why it matters:** the seed input can be skipped, and the alternative real seed price is economically absurd, so the cost side of the crop is not trustworthy.
- **Exact fix:** either refuse/queue when no seed lot exists (as the description says) or correct the description and publish the provisional source; and calibrate the winter-wheat seed SKU price.
- **Positive regression:** planting with no seed returns `INSUFFICIENT_INVENTORY` with `buy_input`/`order_input` enabling.
- **Negative regression:** planting with seed consumes exactly the seed units and posts their value.

---

## WW-M08 - Sprout-damaged grade discounts more than sample grade

- **Severity:** Medium
- **Location:** `src/farmbench/engine/grade-discounts.ts` (`sprout_damaged: 0.25`, `sample: 0.15`).
- **What the prompt/code comment claims:** the comment says sprout damage sits "below sample but above US No. 3".
- **What current source does:** the numeric table makes `sprout_damaged` the most heavily discounted grain grade (25% vs 15% for sample). `worstGrade` also ranks by discount, so sample is "better" than sprout-damaged.
- **Why it matters:** grade ordering is non-monotone and contradicts its own documentation; a sample lot can price above a sprout-damaged lot.
- **Exact fix:** make the table monotone (sample >= every non-sample grade) or re-document the intended ordering; if sprout damage should be worse than sample, introduce a separate refusal tier rather than a higher discount than sample.
- **Positive regression:** for any two grades where one is declared worse, its discount is >= the better grade's.
- **Negative regression:** US No. 1 stays at zero discount.

---

## WW-L01 - Prompt claims `direct_csa` as a winter-wheat channel

- **Severity:** Low
- **Location:** `src/farmbench/catalog/data/markets/markets.json` `channels[direct_csa]`.
- **What the prompt claims:** channels are `spot_elevator`, a co-op contract, `direct_csa` and `food_hub`.
- **What current source does:** `direct_csa` lists corn, soybean, dry_bean, alfalfa, canola, potato, pumpkin, sunflower - not winter wheat. Spot, co-op and food hub do accept wheat.
- **Why it matters:** an agent may plan a CSA outlet that refuses the crop.
- **Exact fix:** either add `winter_wheat` to `direct_csa` or correct the prompt/guide.
- **Positive regression:** if added, `sell_direct {channel: "direct_csa", crop: "winter_wheat"}` accepts the lot; negative: other crops' channel membership is unchanged.

---

## WW-L02 - Prompt cites `SPECIALTY_PROGRAMME_TERMS` for winter wheat, but no wheat programme exists

- **Severity:** Low
- **Location:** `src/farmbench/engine/specialty-contracts.ts:684+`.
- **What the prompt claims:** `winter_wheat` resolves through `SPECIALTY_PROGRAMME_TERMS` with a `year_offset = 1` harvest.
- **What current source does:** there is no winter-wheat programme row; the harvest year offset is a catalog property, not a specialty-contract property. `get_crop_guide`'s `specialtyProgrammes` for wheat is empty.
- **Why it matters:** a reader may expect a wheat premium contract that does not exist.
- **Exact fix:** correct the prompt/guide (or add a wheat programme if intended).
- **Positive regression:** guide lists only programmes that exist; negative: no premium is invented for wheat.

---

## WW-L03 - `waterStressFactor` is cited as consumed but is advisory

- **Severity:** Low
- **Location:** `src/farmbench/engine/yield.ts:91-140`; `lat.md/crops.md:35`.
- **What the prompt claims:** confirm `WATER_STRESS_KY`/`waterStressFactor` are consumed at the right stages.
- **What current source does:** `WATER_STRESS_KY` is consumed through `etDeficitYieldFactor`; `waterStressFactor` itself has no production caller (only validity tests).
- **Why it matters:** a reader may think the legacy calculator is a live multiplier.
- **Exact fix:** correct the prompt/lat wording; no code change required.
- **Positive regression:** docs name only live paths; negative: n/a.

---

## WW-L04 - Implementation note says the mulch bonus is consumed "at harvest"; it is consumed at planting

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-completion.ts:980-990`.
- **What the prompt claims (Current implementation notes):** `MULCH_BONUS_CROPS` is "consumed at harvest".
- **What current source does:** the mulch-before-till leg is priced at planting settlement (`establishmentBonus`), and only on the whole-field path; the zoned path never applies it.
- **Why it matters:** the note misstates where the mechanic lives, and the live path does not cover the shipped field.
- **Exact fix:** correct the note and (if intended) apply the mulch leg in the zone commit.
- **Positive regression:** a mulch-before-till zone planting earns the +2.5% leg; negative: till-before-mulch earns nothing.

---

## WW-L05 - `estimateFieldHarvestMoisturePct` is not the settlement entry point

- **Severity:** Low
- **Location:** `src/farmbench/engine/harvest-moisture.ts:30` vs `136-200`, `src/farmbench/engine/crop-completion-harvest.ts:527`.
- **What the prompt claims:** `estimateFieldHarvestMoisturePct` is consumed at settlement.
- **What current source does:** settlement calls `estimateHarvestMoisture`, which prefers the humidity-aware `estimateFieldHarvestMoistureWithHumidityPct` and only falls back to the plain estimator when no humidity series exists.
- **Why it matters:** minor citation drift; behaviour is a superset.
- **Exact fix:** correct the prompt citation.
- **Positive regression:** n/a; negative: n/a.

---

## WW-L06 - Exported intervention helpers have no production caller

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-interventions.ts:455` (`reiEntryOutcome`), `506` (`diseaseWindowSprayValue`).
- **What the lat docs claim:** these grade spraying and REI entry.
- **What current source does:** both are exercised only by tests; REI is enforced elsewhere (`src/farmbench/engine/application-constraints.ts:641-645`, `src/farmbench/tools/registry/field-work.ts:1377-1386`).
- **Why it matters:** two documented mechanics are not in the loop; a future caller could duplicate REI logic.
- **Exact fix:** either wire them into the spray path or mark them advisory/remove them.
- **Positive regression:** one REI authority; negative: no duplicate penalty.

---

## WW-04 - All winter-wheat catalog magnitudes remain low-confidence estimates

- **Severity:** Low (prior ID, remains)
- **Location:** `src/farmbench/catalog/data/crops/winter_wheat.json` `provenance` (calendar `fs25_reference`, gdd/seeding/economics/nitrogen `estimate`, yield `usda_nass`; all `low`); `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`.
- **What the prompt claims:** the crop's numbers are calibrated.
- **What current source does:** every magnitude is provisional/low, and seed price is a 1-cent floor.
- **Why it matters:** economic conclusions are unavailable until calibration.
- **Exact fix:** register sourced values for yield, GDD, seeding and price.
- **Positive regression:** a provenance report shows no provisional gaps for wheat; negative: low-confidence values still fail coverage instead of shipping as calibrated.

---

## Enhancement pass summary

Re-derived against the current tree with read/grep only (no runtime probe; see `verification.md`). Every finding was re-checked or carried forward with its original evidence class; none was contradicted.

| ID | Severity | Disposition | Basis |
|---|---|---|---|
| WW-C01 | Critical | Confirmed | `crop-zones.ts:653-693,704-708,528` - no chill or vernalization GDD scaling on zones |
| WW-C02 | Critical | Confirmed | `crop-zone-commit.ts:488-500`; `crop-zones.ts:1071-1155` |
| WW-01 | Critical | Confirmed | `winter_wheat.json:45-58`; `run-config.ts:103-115`; `season/manager.ts:9` |
| WW-H01 | High | Confirmed | `RMA_CROP_PROFILES` (`calibrated-finance.ts:134-210`) has no winter_wheat |
| WW-H02 | High | Confirmed | zone summary at `observability.ts:511-518` omits stage/vernalization/stress |
| WW-H03 | High | Confirmed | `CROP_SPRAY_WINDOWS` (`pests.ts:1250-1282`) has dry_bean, barley, potato only |
| WW-H04 | High | Confirmed | no channel lists `straw-bedding`; `strawIncomeOnceKey`/`strawIncomeAlreadyPosted` uncalled (`market-sale-paths.ts:245-253`) |
| WW-H05 | High | Confirmed | zoned dispatch at `registry-work-order-harvest.ts:262-264` precedes the window gate at `:326-370` |
| WW-H06 | High | Confirmed | `finalPlantingCoverage` only in `crop-completion.ts:838`; none in zone commit |
| WW-M01 | Medium | Confirmed | DON persisted only for barley (`crop-completion-harvest.ts:973-979`) |
| WW-M02 | Medium | Confirmed | `sign_forward_contract` appears only as an enabling-tool hint (no registry entry) |
| WW-M03 | Medium | Confirmed | `cropCalendarWindow` offsets only `endDay` (`catalog/crops.ts:269-281`); published at `observability.ts:1005-1040` |
| WW-M04 | Medium | Confirmed | no `winter_wheat` in `REPLANT_TRIGGERS`; canola-only stand fraction at `crop-completion.ts:1006-1010` |
| WW-M05 | Medium | Confirmed | water/N/next-tool block gated on sorghum (`observability.ts:869-901`) |
| WW-M06 | Medium | Confirmed | no `heave` symbol in `src/`; hardened slope applied unconditionally (`agronomy.ts:834-845`) |
| WW-M07 | Medium | Confirmed | `resolveSeedInventory` returns null consumption when stock is short (`registry-work-order-planting.ts:392-462`) |
| WW-M08 | Medium | Confirmed | `GRADE_DISCOUNTS.sprout_damaged = 0.25` > `sample = 0.15`; `worstGrade` ranks by discount (`grade-discounts.ts:45-48,91-105`) |
| WW-L01 | Low | Confirmed | `direct_csa` crop list (`markets.json:77-89`) excludes winter wheat |
| WW-L02 | Low | Confirmed | no wheat row in `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:684`) |
| WW-L03 | Low | Confirmed | `waterStressFactor` has no production caller (only public exports/advisory labels) |
| WW-L04 | Low | Confirmed | mulch leg priced at planting (`crop-completion.ts:980-1001`) |
| WW-L05 | Low | Confirmed | settlement calls `estimateHarvestMoisture` (`crop-completion-harvest.ts:527`), which falls back to `estimateFieldHarvestMoisturePct` (`harvest-moisture.ts:300`) |
| WW-L06 | Low | Confirmed | `reiEntryOutcome`/`diseaseWindowSprayValue` have no production caller |
| WW-04 | Low | Confirmed | all `winter_wheat.json` provenance rows are low confidence |

Counts: 24 confirmed / 0 corrected / 0 invalidated / 0 new. Fix review: the highest-value fixes are shared-surface fixes (zoned harvest/plant settlement, `finalStandFraction`, `REPLANT_TRIGGERS`) and must not be implemented per-crop - they collide with the sunflower/canola/soybean reports and with the flower overlay branch (`_synthesis/02-cross-report-conflicts.md` §8). WW-H04's fix must choose one owner for the straw once-key rather than adding a second stamp writer.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PP-GATE` - Prevented planting requires unplanted/unharvested acres, capped and re-checked. Source: `tools/registry/insurance.ts; engine/insurance-engine.ts`. Test: `tests/unit/engine/enh-prevented-planting.test.ts`.
- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
