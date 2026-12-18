# Findings and fixes - soybean

Ranked Critical / High / Medium / Low. Every finding is source-verified in the current repo.
No runtime probe was authorized, so regression scenarios are proposed, not executed.
Config record for all scenarios: seed `1`, ruleset `standard` (realism spatial defaults),
opening scenario `standard` 40-acre F-001, horizon 365 days.

Counts: **Critical 0, High 2, Medium 6, Low 9** (17 total).

---

## SOY-01
**High - The catalog 70 bu/ac yield ceiling is not a hard bound; caller-declarable management-zone yield potential (0-200%) multiplies it with no settlement clamp.**

Evidence: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` builds
`yieldPotential({catalogMaxYield: crop.yield_ceiling.quantity, ...}) * managementZoneYieldFactor(...) * seedbedFactor * (1+establishmentBonus)`; `src/farmbench/engine/soil.ts#managementZoneYieldFactor`
accepts 0-200%; `src/farmbench/engine/crop-zones.ts#plantZone` applies
`Math.max(0, Math.min(2, zoneFactor))` to the potential; `src/farmbench/engine/field-zones.ts#ZONE_YIELD_POTENTIAL_MAX`
is 200; `define_management_zones` accepts a caller `plan` with `yieldPotentialPct` up to 200
(`src/farmbench/tools/registry/advanced-systems.ts`); opening strips already ship 108-120%.
Arithmetic: 70 x 2.0 x 1.08 (prepared seedbed) x 0.875 (final stand) ~= 132 bu/ac potential, and
even a 110% zone (72.8 bu/ac) exceeds 70 with optimal otherwise factors. The lot is minted from
`stand.yieldPotentialPerAcre x cumulativeQuality` with no re-clamp in `harvestToInventory`.

Exact fix: clamp the stand potential at creation to the catalog ceiling in
`applyPlantCompletion` and `plantZone` - `yieldPotentialPerAcre = Math.min(crop.yield_ceiling.quantity, computed)` -
or, if zone differentiation must remain, make `define_management_zones` ignore caller
`yieldPotentialPct` and derive it from samples (`buildFieldZonesFromSamples`) only, echoing the
caller value in `ignoredArgs`.

Regression scenarios:
- Positive: on A+ ground with 140k seed, prepared seedbed and a declared 200% zone, harvested soybean never exceeds 70 bu/ac, and the declared zone is echoed as ignored or clamped.
- Negative: a 100% zone and a 90% zone keep their existing relative yields, and all non-soybean crops are unchanged bit-for-bit.

---

## SOY-02
**High - `settle_specialty_contract` omits the state-derived moisture shrink, drying fee and storage mycotoxin sample cap that spot, elevator and direct outlets enforce.**

Evidence: `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` takes
`grade` from `lot.grade` + `contaminationDowngrade` and calls `settledLotPriceCents` with
`lotQualityPricingInputs` only - no `settlementGradeCapForLot`, no `effectiveGradeForLot`, no
`elevatorScaleShrink`, no `elevatorDryingFeeCents`. Contrast
`src/farmbench/tools/registry/markets-tool-sell-spot.ts` (mycotoxin cap + shrink + drying),
`src/farmbench/tools/registry/logistics.ts#settle_elevator` (`effectiveGradeForLot` + shrink + drying)
and `src/farmbench/tools/registry/market-channels.ts` (`directSaleEffectiveGrade`). A soybean lot
at 17.9% moisture can settle the full quantity through the premium channel while the elevator
would shrink it ~15% and a wet-held lot can keep US No.1 where spot would cap it to sample.

Exact fix: reuse the shared sale-grade and shrink helpers inside the specialty handler -
`const cap = settlementGradeCapForLot(lot, mycotoxinRiskIndex(...), SAMPLE_GRADE_MYCOTOXIN_THRESHOLD)`,
`const shrink = elevatorScaleShrink(quantity, lot.moisturePct, handlingProfile.elevator_drying_gate_pct, 3)`,
subtract `elevatorDryingFeeCents(...)`, and pass the capped grade and paid quantity to
`contractSettlementCents`.

Regression scenarios:
- Positive: a 17.9% soybean lot sold on a specialty contract nets the same shrink and drying deduction as at the elevator, and a wet-held lot with mycotoxin index >= 50 is paid at sample grade.
- Negative: a dry 12% US No.1 IP lot with all gates met still earns exactly its commodity value plus the 50 or 75 c/bu programme premium.

---

## SOY-03
**Medium - The direct/CSA/food-hub outlet pays gross bushels with no elevator shrink or drying charge.**

Evidence: `src/farmbench/tools/registry/market-channels.ts` passes `paidQuantity = quantity`
and a literal drying fee of `0` into settlement (around the `sell_direct` settlement block),
while spot and elevator convert moisture to paid bushels. The grade still falls through
`effectiveGradeForLot`, so a wet lot is graded down but never shrunk.

Exact fix: either document the direct channel as moisture-inclusive by design in
`lat.md/marketing-channels.md` and publish the paid-quantity rule in the tool result, or apply
the same `elevatorScaleShrink`/`elevatorDryingFeeCents` seam used by `sell_spot` to the direct
settlement when `lot.moisturePct` exceeds the handling profile gate.

Regression scenarios:
- Positive: a 16% lot sold direct reports paid quantity and net cents that reconcile with the wet-elevator figure within one cent, or an explicit `moistureBasis: 'as-delivered'` disclosure.
- Negative: the 22% direct premium on a dry lot is unchanged, and channel capacity/labour charges are unchanged.

---

## SOY-04
**Medium - Soybean has no catalog elevator drying-fee rate, so two outlets charge different drying bills for the same lot.**

Evidence: `src/farmbench/catalog/data/grain-handling.json` soybean
`elevator_drying_fee_cents_per_bu_per_point` is `null`;
`src/farmbench/engine/elevator.ts#elevatorDryingFeeCents` then charges a flat
`PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU` (8 c/bu) with no per-point scaling at `sell_spot`,
while `settle_elevator` passes a hard-coded `8` and charges `8 x (moisture - 13)` cents/bu. At
16% moisture that is 8 c/bu at spot versus 24 c/bu at the elevator; `market-system.ts` Night
delivery uses the flat form again.

Exact fix: publish one soybean rate (or a named provisional per-point constant) and resolve it
through a single helper used by `sell_spot`, `settle_elevator`, `market-system` and the depot;
never pass a literal `8` from a handler.

Regression scenarios:
- Positive: at 16% moisture, `sell_spot`, `settle_elevator` and the Night delivery post the identical drying fee for the same quantity.
- Negative: a 12.5% lot pays zero drying at every outlet.

---

## SOY-05
**Medium - The SB-05 IP-backed 0.8 settlement fallback cannot see a signed specialty contract and depends on a field label written only after harvest.**

Evidence: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` calls
`ipBackedContractFactor(crop.id, field.specialtyIdentity?.programmeId, hasOpenContractForCrop(state, crop.id))`;
`src/farmbench/engine/crop-completion.ts#hasOpenContractForCrop` reads only
`state.market.contracts` (forward contracts), not
`src/farmbench/engine/specialty-contracts.ts#signedSpecialtyContractsFor`;
`src/farmbench/tools/registry/markets-specialty.ts` writes `field.specialtyIdentity` only in
`sample_lot`/`record_isolation`, which require a harvested lot. Net effect: a first-year
programme crop carries no programme label at harvest (factor 1), while a field labelled in a
prior year takes 0.8 even with a signed specialty contract.

Exact fix: in `applyHarvestCompletion`, resolve the programme and contract presence from state -
programme from the signed specialty contract or the planted seed lot's `specialtyIdentity`, and
contract presence from `signedSpecialtyContractsFor(state)` OR `hasOpenContractForCrop` - then
call `ipBackedContractFactor`.

Regression scenarios:
- Positive: a programme-labeled soybean field with a signed specialty contract settles at factor 1, and the same lot with no contract settles at 0.8, in the same season.
- Negative: commodity soybean with no programme label is never haircut.

---

## SOY-06
**Medium - The high-oleic/food-grade soybean premium is paid on identity paperwork alone; there is no oil-quality or variety gate, and both soybean programmes share the `seed-soybean` approved SKU.**

Evidence: `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` gives
`high_oleic_soybean` documents `approved_seed_sku/isolation_record/cleanout_log/off_type_sample`
and `approvedSkuIds: ['seed-soybean']` (the same list as `ip_soybean`);
`#specialtyIdentityGates` checks only those documents plus audit/refuge;
`src/farmbench/tools/registry/markets-specialty.ts` settles `specialtyProgrammePremiumCentsPerBu`
(75 c/bu) when the gates pass. No oleic acid, oil, or protein measurement exists anywhere in
the gate set, and the programme's own obligation text says "quality test at delivery".

Exact fix: add a `quality_test` document id to the high-oleic programme terms, persist a lab
result on the lot (e.g. `oilProfilePct` from a paid residue-lab-style action), add a gate in
`specialtyIdentityGates` requiring the measured oleic share in a published band, and give the
high-oleic programme its own approved seed SKU.

Regression scenarios:
- Positive: a lot with commodity soybean genetics and perfect paperwork is refused the 75 c/bu premium until a qualifying oil test is persisted.
- Negative: a genuine high-oleic lot with the test and the four identity documents earns exactly 75 c/bu over the engine commodity price.

---

## SOY-07
**Medium - Soybean is absent from the frost hardiness table, so planting and harvest frost gates never apply and no harvest frost quality risk is persisted.**

Evidence: `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` lists pumpkin, dry bean,
potato, corn_early, sugar beet, sunflower, small grains, forages, flowers and perennials - not
soybean (nor corn or sorghum). `#frostHarvestGate` returns `gated: false` for any crop not in
the table; `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS` is derived from the same
table, so the planting gate also skips soybean;
`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` only prices
`frostQualityRisk` when the gate accepted it.

Exact fix: add `soybean: 2` (tender annual, matching dry bean/pumpkin) to
`FROST_CROP_HARDINESS_C`, with a calibration note, so both frost gates and the harvest quality
risk apply; or, if soybean is deliberately exempt, record the exemption in the table's
comment and in `lat.md/weather.md` so the absence is intentional.

Regression scenarios:
- Positive: a harvest booked with a forecast of 0 C on soybean returns `FROST_RISK`, requires an explicit override, and the accepted override persists a bounded quality risk on the lot.
- Negative: a mild 10 C forecast books with no gate, and the kill gate for a young stand keeps its existing 0 C default behavior for crops not in the table.

---

## SOY-08
**Medium - The published Sep 25-Nov 15 harvest window is advisory for soybean, and the late-harvest damage set is incomplete (no soybean sprout damage, no frost risk, standing shatter not settled).**

Evidence: `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` hard-gates
the window only for dry_bean, sugar_beet and year-offset harvests; soybean gets only
`outsideCatalogWindowWarning`. The wet-autumn sprout helper
`src/farmbench/engine/harvest.ts#sproutDamagePctForHarvest` is applied only when
`crop.id === 'winter_wheat'` in `applyHarvestCompletion`. The standing shatter persisted by
`src/farmbench/engine/phenology.ts#advanceCropStandTick` is read only by an observation alert.

Exact fix: decide and encode one policy - either a soybean `OUTSIDE_HARVEST_WINDOW` gate like
dry bean, or an explicit late-window penalty tied to the catalog end day (e.g. extend the
moisture-coupled delay term past Nov 15 and add soybean sprout damage from wet days after the
window). In either case, consume `stand.shatterPct` as a floor on the harvest shatter factor in
`harvestShatterFactor`.

Regression scenarios:
- Positive: a soybean harvest on Nov 25 shows a specific late-window penalty (or refusal) and a lot with 12% standing shatter persists at least that loss into settlement.
- Negative: a Sep 30 harvest at 13% moisture has no window penalty and no extra shatter beyond the calibrated moisture curve.

---

## SOY-09
**Low - Shatter risk is not on `get_field_status`: the 11% threshold and 0.5 bu/ac-per-point curve are unpublished to the agent.**

Evidence: `src/farmbench/tools/registry/observability.ts#getFieldStatus` publishes stage,
water stress, pollination and predicted moisture but no shatter read; only
`src/farmbench/engine/observe-alerts.ts` raises a >=5% standing-shatter alert, and
`src/farmbench/engine/observe-views.ts#harvestExplainView` shows a shatter limiter.

Exact fix: add `shatter` to `getFieldStatus` from
`soybeanShatterBushelsPerAcre(predictedMoisturePct)` plus `stand.shatterPct`, with the 11%
threshold and the enabling `harvest_field`.

Regression scenarios:
- Positive: at a predicted 9% moisture the status shows the nonzero shatter estimate and recommends harvest.
- Negative: at 14% moisture the estimate is zero.

---

## SOY-10
**Low - No soybean entry in `CROP_SPRAY_WINDOWS` despite soybean aphid, spider mite and white mould profiles.**

Evidence: `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` has dry_bean, barley and potato
only; `#cropSprayWindowAlert` therefore never raises a soybean window. Soybean profiles exist at
`PEST_PROFILES.soybean_aphid`, `.two_spotted_spider_mite`, `.white_mould`, `.waterhemp`.

Exact fix: add `soybean: { cropId: 'soybean', profileId: 'white_mould', startsBeforeFloweringDays: 7, endsAfterFloweringDays: 14, actionPressure: actionThreshold, enablingTool: 'spray_field' }`
to `CROP_SPRAY_WINDOWS`.

Regression scenarios:
- Positive: a soybean stand approaching flowering with white-mould pressure gets an actionable window alert.
- Negative: a dry stand below action pressure gets no alert.

---

## SOY-11
**Low - Two variety authorities disagree and the crop guide publishes only the engine one.**

Evidence: `src/farmbench/engine/varieties.ts#VARIETIES` has `soybean-2.0mg`/`soybean-2.8mg`;
`src/farmbench/catalog/data/varieties/varieties.json` has `soybean_early_group_1`;
`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` accepts either;
`getCropGuide` lists only `varietiesForCrop`.

Exact fix: publish the union in `getCropGuide` (engine + catalog varieties for the crop), or
delete the duplicate table and keep one authority.

Regression scenarios:
- Positive: the guide lists every variety id the planting tool accepts.
- Negative: an unknown variety id is still refused with `UNKNOWN_VARIETY`.

---

## SOY-12
**Low - Orphan helpers with no live caller: `advanceStandDayWithClimate`, `projectedAnthesisDayPercentiles`, `authorizeStorageEntry`, `siloHeatingRiskLots`.**

Evidence: `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (only definition),
`#projectedAnthesisDayPercentiles` (only definition), `src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry`
(only a comment reference), `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots`
(test callers only).

Exact fix: delete the unused exports, or wire them where the docs claim they run
(`authorizeStorageEntry` -> the live bin-entry path; `advanceStandDayWithClimate` -> the climate
regime path) and add a caller. Keep `siloHeatingRisk` (live per-lot).

Regression scenarios:
- Positive: a caller-count check shows each retained helper has a production caller.
- Negative: deleting them changes no state hash (replay a golden scenario after removal).

---

## SOY-13
**Low - The prompt-cited symbol `applyCombineLoss` does not exist.**

Evidence: no `applyCombineLoss` in `src/`; the live equivalent is
`src/farmbench/engine/harvest.ts#combineLossFromSettings`, consumed inside
`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` with the
`combineLossApplied` single-writer stamp.

Exact fix: correct the prompt/design reference to `combineLossFromSettings` +
`applyHarvestCompletion` (documentation only; no code change needed).

Regression scenarios:
- Positive: a search of the docs for `applyCombineLoss` returns nothing.
- Negative: the combine-loss behavior for a fast ground speed still docks value and caps rotor loss at 25%.

---

## SOY-14
**Low - The soybean shatter limiter cites the wrong source symbol.**

Evidence: `src/farmbench/engine/observe-views.ts#harvestExplainView` around the shatter limiter
names `timing-curves.ts#shatterLossFactor`, while the soybean curve is
`src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`.

Exact fix: branch the cited `source` string by crop (`soybeanShatterBushelsPerAcre` for soybean,
`shatterLossFactor` otherwise).

Regression scenarios:
- Positive: a soybean explain block names the calibrated-weather symbol.
- Negative: a canola explain block still names `shatterLossFactor`.

---

## SOY-15
**Low - Harvest pollination value is recomputed from harvest-day weather and current hives instead of the flowering-window record, so a hive placed after flowering still raises lot value.**

Evidence: `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` calls
`canonicalPollinationFactor` with the harvest-day weather and current hive counts; the stand's
per-day flowering record (`qualityHistory[].pollinationFactor`) is not read.

Exact fix: at harvest, cap the pollination value factor by the stand's flowering-window mean
`pollinationFactor` from `qualityHistory` (or skip the harvest value factor when the stand has
no flowering records), so service is priced where it was rendered.

Regression scenarios:
- Positive: hives added after flowering leave the lot value factor at 1.
- Negative: hives present through flowering produce the same harvest factor as before.

---

## SOY-16
**Low - The Fahrenheit-to-Celsius GDD conversion helper is public but has no live tool consumer.**

Evidence: `src/farmbench/core/units.ts#fahrenheitDaysToCelsiusDays` (scale 1/1.8) is exported
through `public/core.ts`; no tool or engine path calls it.
`src/farmbench/catalog/crops.ts#assertCanonicalGddUnits` is the only enforcement of the
convention.

Exact fix: if an agent-facing tool ever accepts degree-days, route it through
`fahrenheitDaysToCelsiusDays` with a unit argument; otherwise document that the guard alone
enforces Celsius and mark the converter as library-only.

Regression scenarios:
- Positive: a tool accepting 100 F-days reports 55.56 C-days (100 / 1.8), never 37.78 (the ±32 error).
- Negative: a catalog row with an ambiguous `to_maturity_days` key still fails load.

---

## SOY-17
**Low - The replant target population disagrees with the catalog final stand.**

Evidence: `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS.soybean` uses
`targetPlantsPerAcre: 135_000`, while the catalog's 140,000 seeds/ac x 0.875 =
122,500 final stand; the comment on the table says targets must match the catalog conversion.

Exact fix: set the soybean replant target to `Math.round(140000 * 0.875)` (or derive it from
`seedPopulationForCrop` at load) and keep the 65,000 thin-stand threshold's relationship
documented.

Regression scenarios:
- Positive: the replant advice target equals the establishment block's final stand.
- Negative: a stand above the threshold still receives no replant recommendation.
