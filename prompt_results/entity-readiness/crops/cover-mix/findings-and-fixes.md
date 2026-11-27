# Findings and fixes — `cover_mix` individual-entity audit

Ranked by severity. Every finding is source-verified (no dispatcher probe was run). Each has an exact file/symbol fix and a positive + negative regression scenario. Counts: **Critical 2 / High 4 / Medium 6 / Low 2**.

---

## CM-01 — Critical — 5,000¢/ac soil-service credit is read then discarded; no posting anywhere

**Observed:** `crop.soil_service_credit_cents_ac` has exactly four references in `src/`: the schema (`catalog/schemas.ts:203`), the catalog row (`catalog/data/crops/cover_mix.json:61`), a planting precondition (`tools/registry-work-order-planting.ts:421-424`), and `engine/crop-completion.ts:639` where it is assigned to `soilCredit` and then explicitly voided at `:679` (`void soilCredit;`). No `postLedgerEntry`, NAV bucket or scoring field consumes it. The headline economic loop (a one-time 5,000¢/ac ecological service posted to the following crop) does not exist in code. This is a core-loop blocker and materially misleading advertised capability.

**Fix:** In `engine/crop-completion.ts#applyHarvestCompletion` cover-termination branch (`:767-787`) and/or `engine/crop-operations.ts#applyCoverTermination` (`:963-998`), compute `creditCents = Math.round((crop.soil_service_credit_cents_ac ?? 0) * field.acres)` and post once via `postLedgerEntry` (`engine/ledger.ts:132`) as `{other_income debit cash / credit crop_sales or a dedicated soil_service account}`, guarded by a persisted `serviceCreditPostedYearIndex` on the field so it cannot double-post across ticks/years. Thread the catalog crop into `applyCoverTermination` (currently receives no crop) or read it from `state` via the work-order `cropId`. Add a `serviceCreditCents` bucket in `engine/scoring.ts#scoreFarmRun:813` sourced from the ledger, not from a caller label.

**Positive regression:** Plant cover_mix, terminate via public tool, run Night settlement; assert exactly one `postLedgerEntry` of `acres × 5000` cents and that NAV/score increases by that amount once, and that a second `end_phase`/year does not re-post.

**Negative regression:** Terminate a cover_mix with no soil-service field (null) or a double termination call; assert zero credit and no unbalanced ledger / no duplicate notice id.

---

## CM-02 — Critical — Public termination delivers zero N; the only 38 lb/ac path is behind an `UNPRICED_CROP` refusal

**Observed:** `engine/crop-operations.ts#applyCoverTermination:979-982` computes `biomassKgHa = field.forageKgHa ?? field.residueKgHa ?? 0` and credits `coverCropNitrogenCredit(biomassKgHa)` (`engine/soil.ts:891`). A `cover_mix` planted through `plant_field` never receives `forageKgHa` — `applyPlantCompletion` (`crop-completion.ts:724-740`) writes stand/soil/weed state but no biomass; nightly agronomy has no biomass accumulator for a cover stand. So `terminate_crop` (`tools/registry/field-work.ts:337`) credits zero N and zero residue. The branch that does credit the catalog 38 lb/ac (`crop-completion.ts#applyHarvestCompletion:764-786`) is unreachable because `createHarvestWorkOrder` rejects `base_price === null` with `UNPRICED_CROP` (`registry-work-order-harvest.ts:78-90`). Both completion handlers run for a terminate order (`scheduler/index.ts:1623,1674`), but only the zero path applies cover physics.

**Fix:** Add a stage/biomass accumulator for `cover_mix` stands in `engine/agronomy.ts#createAgronomySystem` that writes `field.forageKgHa` from accumulated GDD and a catalog biomass-per-GDD band (source-provisional), and make `applyCoverTermination` read the catalog `nitrogen_credit_lb_ac` (converted ×1.12085) scaled by realized biomass fraction rather than `forageKgHa ?? residueKgHa` (which borrows unrelated residue). Separately, allow `createHarvestWorkOrder` to accept a null-price cover crop as a termination alias only if the spec wants that path; otherwise remove the dead 38 lb/ac branch and make termination the single writer.

**Positive regression:** Plant cover_mix, advance ≥ one vegetative stage, terminate via `terminate_crop`; assert soil N increases by the catalog-derived, biomass-scaled credit and `residueKgHa` increases from the stand's own biomass (not from prior residue).

**Negative regression:** Terminate a freshly planted stand with no accumulated biomass / a failed stand; assert zero credit and zero residue (no full flat credit), no exception, and no work-order charge leak.

---

## CM-03 — High — Rotation +2% quality / -0.05 weed carryover unreachable: cover_mix never enters `fieldHistory`

**Observed:** `refinedRotationQualityFactor` grants ×1.02 when `last === 'cover_mix'` (`crop-quality.ts:354-356`) and `rotationWeedPressure` returns -0.05 for the same (`crop-quality.ts:592-612`); both are consumed by `agronomy.ts:1311-1322` as `managementQuality`. But `fieldHistory` is written only by `withFieldHistory` in harvest settlement (`crop-completion.ts:1263,1286`), which cover_mix skips via the early return at `:767`. `terminate_cover` never writes history. `withPlantingHistoryQuality` (`field-history.ts:465`) and `withFieldAndZoneHistory` (`:270`) have zero callers. Therefore no live path records `cropId: 'cover_mix'` in `fieldHistory` (standard ruleset) and both benefit branches are dead. In `realism_v1`, `terminateZoneCover` writes `priorCropHistory` (`crop-zones.ts:690-711`), which `refinedRotationQualityFactor` does not read — so it is also ineffective there.

**Fix:** Add `field = withFieldHistory(field, 'cover_mix', clock.yearIndex, creditLbAc)` in `applyCoverTermination` (and in the cover-return branch of `applyHarvestCompletion`), so a grown cover mix persists a history record; make `refinedRotationQualityFactor`/`rotationWeedPressure` read the same history store the zone path writes in `realism_v1` (merge `priorCropHistory` into `fieldHistory` via `mergeFieldZoneHistoriesToField`).

**Positive regression:** Year 1 plant+terminate cover_mix; Year 2 plant corn on the same field; assert `managementQuality` includes ×1.02 and the weed-pressure term is -0.05, and that the next crop's `cumulativeQuality`/settled value is higher than an otherwise identical no-cover control.

**Negative regression:** Plant/terminate a non-cover crop; assert no ×1.02/-0.05; assert history is capped at 4 entries and a repeated cover_mix does not stack unbounded benefits.

---

## CM-04 — High — `interseed_allowed` flag has no reader; no tool can interseed `cover_mix`

**Observed:** `interseed_allowed: true` is catalog truth (`cover_mix.json:23`, schema `catalog/schemas.ts:170`) but a source-wide search finds no reader. The only "intercrop" tools are `plant_intercrop`/`graze_cover_crop`/`terminate_intercrop` (`tools/registry/intercropping.ts:22-164`), and `plantIntercrop` accepts only clover/vetch/cereal_rye via `isIntercropId` (`engine/intercropping.ts:41-63,92`). `plant_field` has no interseed mode. The only `INTERSEED` crop cannot be interseeded by any public action — the worst-practice "drilling as a sole crop" is the only available option.

**Fix:** Add an `interseed` flag/mode to `createPlantingWorkOrder` (`registry-work-order-planting.ts:385`) that reads `crop.planting.interseed_allowed`, binds the companion/stand seed rows (70/16/7), and records an `interseeded` seam on the field; or extend `INTERCROP_PROFILES`/`isIntercropId` to admit `cover_mix` with a catalog-derived seed cost and credit. Wire the flag into the planting availability/validation so it cannot be silently ignored.

**Positive regression:** Call `plant_field` with `interseed:true` and `cropId:'cover_mix'`; assert a work order is created with all three seed rows and a persisted interseeded field seam consuming no sole-crop area conflict.

**Negative regression:** Call `plant_field` with `interseed:true` for a crop with `interseed_allowed:false`; assert `VALIDATION_ERROR`/`UNSUPPORTED_CROP` and no state mutation or seed debit.

---

## CM-05 — High — No observation of biomass, N-credit potential or termination deadline

**Observed:** `get_field_status` (`tools/registry/observability.ts#getFieldStatus:250-362`) publishes soil/stand/stress telemetry but no `forageKgHa`, N-credit potential, species populations or termination window/deadline. `get_crop_guide` (`:774-877`) publishes a generic grain stage ladder only. `get_intercrop_status` (`registry/intercropping.ts:114-163`) publishes `forageKgHa`/`nitrogenCreditKgHa`/`terminationEligible` but only for `field.intercrop` companions, not a `cover_mix` stand. `FieldObservation` (`engine/observe.ts:509`) has no cover-biomass or credit field. An agent cannot make a cover-mix decision from published state.

**Fix:** Extend `getFieldStatus` rows (and `FieldObservation` in `engine/observe.ts:509`) with `coverMix: { forageKgHa, nitrogenCreditPotentialLbAc, serviceCreditCents, stage, terminationWindow, nextTool: 'terminate_crop'|'graze_cover_crop' }` derived from the stand and the catalog row; publish the spring termination season from `cover_mix.json:48-50` and a computed deadline in `get_crop_guide`.

**Positive regression:** After planting and advancing a cover_mix stand, call `get_field_status`; assert biomass, N-credit potential and `nextTool:'terminate_crop'` appear and change monotonically with GDD.

**Negative regression:** On a non-cover field, assert no coverMix block; on a terminated field, assert `nextTool` switches to the following-crop tool and no stale deadline remains.

---

## CM-06 — High — Sep 1 – Oct 5 window is catalog-only and timing factors are inert on null yield

**Observed:** `cover_mix.json:13-20` defines Sep 1 – Oct 5, but `withinPlantingWindow`/`cropCalendarWindow` (`catalog/crops.ts:178-201`) have zero callers; the engine never enforces the window and `get_crop_guide` does not publish it. `plantingDateYieldFactor` (`timing-curves.ts:138`) and `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR:795` multiply into `annualYieldPotentialPerAcre`, which is 0 for cover crops (`crop-completion.ts:577`), so "too early/too late" has no economic effect. `FINAL_PLANTING_DAYS` (`:744`) has no cover_mix row; `soilTemperatureGate` (`:179`) is used only in realism-zone planting (`crop-zones.ts:328-330`), not standard. No prevented-planting coverage (`RMA_CROP_PROFILES` is corn/soybean only, `calibrated-finance.ts:132-161`).

**Fix:** Publish the catalog window in `get_crop_guide` and enforce/advise it in `createPlantingWorkOrder` (`registry-work-order-planting.ts:385`) with a non-fatal advisory code outside Sep 1–Oct 5. Make `plantingFitness`/`lateInsuranceFactor` also scale cover-mix biomass accumulation (not just yield) in `applyPlantCompletion`/agronomy, so timing changes the N credit. Add a cover_mix row to `FINAL_PLANTING_DAYS` coherent with the null-yield crop (advisory coverage only), and document its non-RMA status.

**Positive regression:** Planting inside the window yields full biomass/N credit; planting Oct 6+ yields an advisory and a lower biomass/N credit in the same seed.

**Negative regression:** A planted cover_mix outside the window is still committable (free will) — assert no crash, no hidden state, and that guard paths fail with a specific code rather than silently zeroing cash.

---

## CM-07 — Medium — 3-species blend rate rows ignored by plant settlement

**Observed:** `createPlantingWorkOrder` reads only `crop.planting.seed_rates[0]` (rye 70 lb/ac) at `registry-work-order-planting.ts:595` and `applyPlantCompletion` validates against the same at `crop-completion.ts:460-478`. Crimson clover (16) and oilseed radish (7) rows, and the three seed-population rows (`seed-populations.ts:67-69`), are consumed only by read-only tools (`w3-read-tools.ts:94,336`) and catalog validation (`assertSeedPopulations:246`). The persona's 70/16/7 blend cannot be expressed/settled. `provisionalCropSeedCostCents` uses `yield_ceiling ?? 0` and `base_price ?? 0`, so a bulk cover-mix plant has zero seed cost unless a seed lot is explicitly consumed.

**Fix:** Iterate all `seed_rates` in `createPlantingWorkOrder`/`applyPlantCompletion`, summing per-component seed units and computing population from `seedPopulationForCrop`; store component rates on the work-order effect and seed inventory debits. Price per-component seed from the catalog/seed-lot rather than provisioning `0` for a null-price crop.

**Positive regression:** A 70/16/7 plant debits all three components, produces a stand population consistent with 18k/60k/25k seeds/lb × 0.6 stand fraction, and posts a positive, bounded seed cost.

**Negative regression:** A missing/unknown component or mismatched unit is rejected at order creation with no inventory debit and no work order persisted.

---

## CM-08 — Medium — Cover-mix nutrient uptake and fixation are inert

**Observed:** `cropNutrientYieldScale` (`nutrient-demand.ts:363-385`) = `yieldPotentialPerAcre / targetInYieldUnits`. For cover_mix, `yieldPotentialPerAcre = 0` (`crop-completion.ts:577`), so `applyCropNutrientUptake` (`crop-nutrients.ts:165-234`) computes zero N/P/K uptake despite the 2.5 dry t/ac baseline and beta shapes (`nutrient-demand.ts:60-64,227-234`). `cropNitrogenFixationFraction` (`:429`) reads `biologicalNitrogenFixationFraction`, which the cover_mix baseline does not set (unlike alfalfa at `:225`), so legume fixation is zero and a hypothetical N application would not suppress anything.

**Fix:** Give cover_mix a biomass-based yield scale (use `targetYield` directly when `yield_ceiling` is null) in `cropNutrientYieldScale`, set a sourced `biologicalNitrogenFixationFraction` on the cover_mix baseline, and reduce it when a caller applies N (in `applyFertilizerWorkOrder`/nightly uptake) so over-application suppresses the fixation credit.

**Positive regression:** A vegetating cover_mix stand draws bounded P/K from soil per `cumulativeBetaUptake` and gets a legume fixation fraction that reduces soil N debit; adding N lowers the fixation-derived credit.

**Negative regression:** A null-baseline/removed stand yields zero uptake without throwing; uptake never overdraws the soil pool (`nutrientMassBalance`).

---

## CM-09 — Medium — `harvestToInventory` has no `cover_crop`/unsellable class guard

**Observed:** `harvestToInventory` (`engine/harvest.ts:418-469`) validates ID/quantity/value only. It does not check the crop's grain-handling class or `base_price`. The standard cover path avoids minting a lot only because `applyHarvestCompletion` early-returns for `cover_mix` (`crop-completion.ts:767`) before `:1152`. The realism-zone harvest (`crop-zones.ts:889-906`) mints a lot from `stand.cropId` with a caller-supplied `referencePriceCentsPerUnit`. Producing a grain lot for an unsellable crop is the exact Critical failure the prompt warns about; here it is latent rather than live.

**Fix:** Add a class/price guard in `harvestToInventory`: accept an optional `handlingClass`/`CropDefinition` and reject `cover_crop` (`catalog/grain-handling.ts:26`) or `base_price === null` with a typed `ToolInputError`/`UNSELLABLE_CROP`, so every caller (standard, zoned, future) is protected at the single lot-mint choke point.

**Positive regression:** Grain crops still mint graded lots; a cover_mix or null-price crop passed to `harvestToInventory` is refused with no lot and no state mutation.

**Negative regression:** Unknown crop id or missing class metadata fails closed (reject) rather than defaulting to saleable.

---

## CM-10 — Medium — Unpriced-quote fallback lets a caller-set price stand (`MAX_SAFE_INTEGER` cap)

**Observed:** `sellSpotLot` (`engine/markets.ts:654`) sets `maxSettlementPriceCents = authoritativeQuote.priceCentsPerUnit * 2` when the quote is positive, but `Number.MAX_SAFE_INTEGER` when it is 0 (`:697-705`); a caller price below that is accepted and posts cash (`:706-759`). `settledLotPriceCents` (`market-sale-paths.ts:108-182`) floors payable to at least 1 cent via `applyCounterpartyTerms` even if the market quote is 0. `sell_spot` itself is safe (it refuses null-price crops, `markets-tool-sell-spot.ts:141-158`), and no live path creates a cover_mix lot, but any non-spot outlet that passes a caller price with a hypothetical cover_mix lot could mint cash from an unsellable crop.

**Fix:** In `sellSpotLot`, when `authoritativeQuote.priceCentsPerUnit <= 0`, reject with `UNPRICED_CROP` instead of capping at `MAX_SAFE_INTEGER`; in `settledLotPriceCents`, return 0 price (no sale) when `gradeAdjustedMarketPriceCents <= 0` regardless of lot value. Add a single no-sale guard keyed on the crop catalog row consulted from state in every sale outlet (`sell_spot`, `sell_direct`, `settle_elevator`, `sell_product`).

**Positive regression:** Priced grain lots still pay the state-derived quote; null-price/unknown crop lots are refused with no ledger post at every outlet.

**Negative regression:** A caller supplies `priceCents`/`valueCents` for a null-price lot; assert rejection and `ignoredArgs` echo, no cash/NAV change, and a balanced ledger.

---

## CM-11 — Medium — No cover-mix stage ladder or termination deadline

**Observed:** `stageForGdd` (`engine/phenology.ts:280-294`) uses the generic grain ladder (planted → emergence → vegetative → flowering → grain_fill → mature). The persona's cover-mix stages (interseeded → emergence → vegetative biomass → winter dormancy → spring regrowth → terminated/grazed) are not modeled; "terminated" is represented by deleting `cropStand`. No spring termination deadline is published (`cover_mix.json:48-50` has only `season: 'spring'`).

**Fix:** Add a cover-specific stage resolver keyed on `cropId === 'cover_mix'` in `stageForGdd`/`advanceStandDay` returning dormancy/regrowth bands, and emit a `terminated` event date derived from the harvest season + biomass target; surface both in `get_field_status` (with CM-05).

**Positive regression:** A fall-seeded mix enters dormancy after frost and regrows in spring; `get_field_status` advances stage and publishes a termination deadline.

**Negative regression:** Non-cover crops keep the existing grain stage ladder bit-identically; a terminated field reports no stale stage.

---

## CM-12 — Medium — `grazeCoverCrop` cannot consume a planted cover_mix stand

**Observed:** `grazeCoverCrop` (`engine/intercropping.ts:224-351`) requires `field.intercrop` with standing `forageKgHa`; a cover_mix planted through `plant_field` has neither, so it returns `PRECONDITION_FAILED`. The tool is advertised as the grazing alternative for cover mixes (`registry/intercropping.ts:49-56`) and is gated on `state.livestock.length > 0` (`:53`). `get_intercrop_status` reports companion forage only. Thus the spring grazing alternative to termination is unreachable for this crop.

**Fix:** Let `grazeCoverCrop` accept either `field.intercrop` or a `field.cropStand.cropId === 'cover_mix'` with accumulated `forageKgHa` (from CM-02), deriving the paddock from the stand; record the graze on the field seam and reduce the termination N credit proportionally to biomass removed.

**Positive regression:** With a herd and sufficient cover-mix biomass, `graze_cover_crop` consumes forage, adds feed reserve and manure N, and a later termination credits only the remaining biomass N.

**Negative regression:** No herd, insufficient biomass, or a terminated stand ⇒ `PRECONDITION_FAILED`/`UNSUPPORTED_SPECIES`, no state mutation, and an `enablingTool` of `buy_livestock` where applicable.

---

## CM-13 — Low — Unsellable-by-design / "harvest = termination" not disclosed to the agent

**Observed:** No tool description or observation states that `cover_mix` has no sale, that "harvest" means termination/grazing, or that "sale" means an ecological service. `get_crop_guide` (observability.ts:774-877) publishes generic grain stages/zone thresholds; `get_field_status` has no such note. The prompt requires this to be explicit.

**Fix:** Add a cover-mix bulletin block in `getCropGuide` and a field note in `getFieldStatus`: `unsellable: true`, `harvestMeans: 'termination_or_grazing'`, `economicLoop: 'soil_service_credit_plus_next_crop_credit'`, `enablingTool: 'terminate_crop'`.

**Positive regression:** `get_crop_guide` for `cover_mix` returns the explicit no-sale/termination note and the Sep 1–Oct 5 window (CM-06).

**Negative regression:** `get_crop_guide` for a grain crop returns no cover-mix note.

---

## CM-14 — Low — Zoned `terminateZoneCover` hardcodes 30 lb/ac and writes a history store rotation does not read

**Observed:** `engine/crop-zones.ts#terminateZoneCover:690-711` defaults `nitrogenCreditLbAc = 30` (not the catalog 38) and writes `zone.priorCropHistory`. `refinedRotationQualityFactor` reads `field.fieldHistory` (`crop-quality.ts:330-362`), and `mergeFieldZoneHistoriesToField` merges `zoneHistories`, not `priorCropHistory` (`field-history.ts:270-297`). So in `realism_v1` the zoned cover credit is inconsistent with the catalog and its history record cannot drive the +2%/-0.05 carryover.

**Fix:** Source the default from the catalog `nitrogen_credit_lb_ac` via the work-order context, and merge `priorCropHistory` into `fieldHistory` (or have rotation helpers prefer `priorCropHistory` on zoned fields) so the zoned seam feeds the same carryover authority.

**Positive regression:** Zoned cover termination credits the catalog 38 lb/ac and the following zoned crop shows the +2%/-0.05 rotation effect.

**Negative regression:** A non-cover zoned termination uses no hardcoded cover credit; history remains bounded at 4 entries.

---

## Verification of severity ranking

- **Critical** = core-loop blocker / advertised capability dead at the money or N-credit seam (CM-01, CM-02).
- **High** = materially misleading reachability/observability gaps that prevent a correct agent from planning the loop (CM-03–CM-06).
- **Medium** = partial mechanics, hidden state, latent guard gaps and material agent friction (CM-07–CM-12).
- **Low** = localized documentation drift and realism-zone inconsistency (CM-13, CM-14).
