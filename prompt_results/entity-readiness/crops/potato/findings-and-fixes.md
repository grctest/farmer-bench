# Findings and fixes — `potato` audit

Source-first findings derived from current `src/`. Severity: **Critical** = state corruption / core-loop blocker / money mint; **High** = advertised capability dead, materially misleading or economically exploitable; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift. Every finding has an exact file/symbol fix and a positive + negative regression scenario. Runtime was not re-probed; all wiring claims are source-verified.

## F-02 — Critical: stored potato lots are shrunk twice per Night

**Finding.** `advanceStoredCropQuality` (`engine/crop-quality.ts:465-511`, called by `agronomy.ts:1365`) applies the storability-derived 1–12%/30-day loss to any lot with `storageQuality`. Independently, the market Night pass shrinks every root-weight-unit lot again through `grainNightShrinkLoss` (`engine/market-system.ts:319-377` → `engine/drying.ts:246-256`, ~0.1%/night via `binSpoilageLossByUnit`) and posts a second `storage` ledger debit (`market-system.ts:384-395`). Both systems run in the same Night tick (`engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-42`: agronomy index 4, markets index 10). A stored potato lot therefore loses roughly twice the intended storability-based shrink, corrupting inventory quantity, valueCents, grade trajectory and NAV.

**Fix.** In `market-system.ts#createMarketSystem` (around `:294-302`), skip lots with `isRootWeightUnit(lot.unit)` in the shrink map, since `advanceStoredCropQuality` is the single authoritative root-lot decay; alternatively make `drying.ts#grainNightShrinkLoss` return `{loss:0, mixingShare:0}` for `isRootWeightUnit(lot.unit)`. Add a single-writer guard so only one Night pass mutates root-lot quantity.

- Positive regression: store a US No.1 potato lot (storability 0.93) for 30 Nights; assert total quantity loss ≈ `(1-(1-0.021)^(30/30))` ≈ 2.1%, not ~5%+, and exactly one `storage` ledger debit.
- Negative regression: assert a stored grain lot (`bu`) still shrinks via the market path and that removing `storageQuality` leaves root lots unchanged (neutral legacy path).

## F-01 — High: no potato specialty programme behind the contract/specialty flags

**Finding.** `potato` is in `SPECIALTY_CROP_IDS` (`catalog/crops.ts:153-162`) and `CONTRACT_GATED_CROPS` (`timing-curves.ts:798-802`), but `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:584-693`) contains only ip_corn, ip_soybean, malting_barley, high_oleic_soybean and ethanol_processor, and `catalog/data/realism/specialty_contracts.json:1-17` is a stub. The contract gate is satisfied by any generic forward contract (`markets.ts#sign_marketing_contract:288-397`) priced at the catalog base (1,200¢/cwt), and the no-contract case only applies `CONTRACT_FALLBACK_FACTOR=0.8` at harvest (`crop-completion.ts:952-955,1141`). The advertised "contract/specialty channel at the grade actually earned", premium paperwork, cure/storability terms and identity gates have no potato-specific implementation and are never re-checked at sale.

**Fix.** Add a potato programme row to `SPECIALTY_PROGRAMME_TERMS` (documents, `premiumCentsPerBu`/per-cwt equivalent, delivery slot, obligations/traps) and wire `specialtyProgrammePremiumCentsPerBu`/`specialtyIdentityGates` into potato harvest/sale (`crop-completion.ts`, `tools/registry/markets-specialty.ts`); or remove `potato` from the two membership sets and stop advertising a specialty channel. Re-check the contract gate at sale time, not only at harvest.

- Positive regression: sign the potato programme with full records, harvest a conforming US No.1 lot, sell through the specialty channel and observe the premium in cash; no contract → 0.8 fallback and no premium.
- Negative regression: missing identity documents or a cancelled contract must fail the specialty outlet and pay only the graded spot/fallback price, never the premium.

## F-03 — High: no cellar/cure condition state; warm/wet holding cannot accelerate rot

**Finding.** The potato handling profile publishes 4–10 °C / 90–95% RH and a 10–14 d cure at ~10–15 °C (`catalog/data/grain-handling.json:270-289`), but those fields are read only as informational output in `store_root_crop` (`storage.ts:1489-1491`). `advanceStoredCropQuality` (`crop-quality.ts:465-511`) decays purely by elapsed days × storability; there is no cellar temperature/humidity state, no tool to set or drift it, and `curingDays` is derived from harvest soil temperature by `potatoCureOutcome` (`crop-quality.ts:99-106`: 5/8/14/21 d tiers), not a managed 13–16 °C cure. Poor cure cannot push US No.1 toward No.2/sample through storage conditions, and `storageLossPctPer30Days` is dropped (harvest writes `storageLossPct: 0` at `crop-quality.ts:407`).

**Fix.** Add a persisted per-structure cellar condition seam (`temperatureC`, `relativeHumidityPct`, `cureDay`) with a management tool (extend `manage_storage`/`store_root_crop`), and modify `advanceStoredCropQuality` to scale `monthlyLoss` outside the 4–10 °C / 90–95% RH band and regrade via `regradedRootGrade` when conditions are abusive. Persist `storageLossPctPer30Days` from `potatoCureOutcome` on the lot and consume it at Night.

- Positive regression: hold identical US No.1 lots at 6 °C/92% RH and at 20 °C/80% RH for 14 days; the warm/dry lot shows greater quantity/value loss and a lower grade.
- Negative regression: an ideal cellar keeps storability/grade within the published 1–12%/30 d band; absent condition state behaves bit-identically to today's neutral path.

## F-04 — High: PVY/blackleg absent and the blight protectant window is untimed

**Finding.** Source-wide search finds zero PVY/blackleg models, products or gates (only `fungicide-blight` exists, `application-constraints.ts:573-587`). `potatoBlightTimingAdjustment` (`crop-quality.ts:817-835`) is fed `sprayedProtectant = any completed fungicide spray on the field` (`crop-completion.ts:1036-1065`), with no spray day relative to the humid/leaf-wetness blight-pressure window, no high-pressure timing test and no PVY/blackleg path. The label gate (stage window, PHI, buffer, rainfast) is real but independent of the economic "window", so an agent cannot act on `predictedFloweringDay`/`blightPressure` to earn a timed-spray benefit.

**Fix.** Add PVY/blackleg pressure profiles/products to `pests.ts`/`application-constraints.ts` and their grade effects; compute `sprayedProtectant` from the spray order's completion day against the recorded `blightPressure`/`leafWetnessHours` window in `crop-completion.ts`, passing spray day into `potatoBlightTimingAdjustment`. Publish the window as an actionable alert with enabling tool `spray_field`.

- Positive regression: a fungicide applied inside a high-pressure vegetative/flowering window preserves US No.1 and storability; outside the window it does not.
- Negative regression: no spray (or spray after flowering per label) under high pressure downgrades to US No.2/sample; PVY exposure changes grade independently.

## F-05 — Medium: `get_crop_guide` is generic for potato

**Finding.** `getCropGuide` (`tools/registry/observability.ts:774-844`) returns only `ZONE_GDD_TARGETS[crop]` (potato = 1350, `crop-zones.ts:126`) and a generic stage/intercrop bulletin (`planted…grain_fill`); it publishes none of the Mar 25–May 5 / Apr 5–25 window, 200 lb/ac N, 1,200¢/cwt contract price, 7–14 d holding or cure/cellar profile. `get_field_status` does expose live blight/soil/stress fields, so the gap is discovery/guidance, not hidden state.

**Fix.** Add a specialty crop profile block to `getCropGuide` built from `catalog/data/crops/potato.json`, `grain-handling.json` and `timing-curves.ts#FINAL_PLANTING_DAYS`, published for `potato` (and other specialty ids) without changing generic crops.

- Positive regression: `get_crop_guide({crop:'potato'})` returns the two windows, N target, base price and storage/cure band.
- Negative regression: `get_crop_guide({crop:'corn'})` output is unchanged.

## F-06 — Medium: calibrated planting tiers and potato replant path are absent

**Finding.** `calibratedPlantingCropForCrop` (`timing-curves.ts:305-312`) returns null for potato, so `calibratedPlantingYieldFactor`/`calibratedPlantingSoilTempGate` never apply; potato uses the legacy slope (optimum DOY 105, 0.003/0.008 per day, 7 °C gate) via `crop-completion.ts:490-503` and `crop-zones.ts:324-330`. `REPLANT_TRIGGERS` (`timing-curves.ts:397-408`) contains only corn/soybean, so `replantTriggered` cannot fire for potato; a failed potato stand only gets a generic `replantEconomics` estimate (`registry-work-order-planting.ts:463-495`), with no work order that rebinds seed pieces and `potato_planter_4row`. The prompt's 7.2 °C gate is the GDD base, not the 7 °C soil gate.

**Fix.** Add potato to `CALIBRATED_PLANTING_WINDOWS`/`calibratedPlantingCropForCrop` and to `REPLANT_TRIGGERS` with a per-acre seed-piece threshold and deadline; extend `createPlantingWorkOrder` with a `replant` action that binds `seed-potato` inventory, the potato planter's `crop_scope`, and labour, producing a new stand.

- Positive regression: a thin potato stand before the deadline triggers a replant order bound to `potato_planter_4row` and yields a refreshed stand.
- Negative regression: corn/soybean replant behaviour is unchanged and late/adequate stands do not trigger a potato replant.

## F-07 — Medium: 3-year rotation and next-season plow are priced advisories, not gates

**Finding.** `rotationIntervalYears` violation (`registry-work-order-planting.ts:121-138`) and `plowRequiredNext` (`:140-142`) only push warning strings; planting proceeds. Economic consequences exist — plow penalty 0.85 (`crop-completion.ts:576`) and rotation quality 0.96 + pathogen pressure (`crop-quality.ts:349-360,567-589`) — but there is no hard prerequisite or enabling-tool alert, and `rotationPathogenPressure` keys only on the same crop, not other solanaceous predecessors.

**Fix.** Make `plowRequiredNext` a blocking condition at plant-order creation with an enabling `till_field` work order (or explicitly document and alert it as a priced penalty), and broaden pathogen pressure history to solanaceous predecessors. Surface the requirement in `get_field_status` as an actionable alert.

- Positive regression: a potato-after-potato field or an unplowed compacted pan is refused until a till order clears the flag; a 3-year rotation + plow earns full yield.
- Negative regression: guard refusal is non-destructive (no seed charged) and names `till_field`; unrelated crops are unaffected.

## F-08 — Medium: early/immature potato harvest has no penalty

**Finding.** `harvestDelayDays = max(0, harvestOrdinal - maturityOrdinal)` (`crop-completion.ts:356-364`) means early harvest yields zero delay, so `potatoCureOutcome`'s `delayPenalty` (`crop-quality.ts:108`) never applies to immature tubers. The catalog's 75–80% tuber water (`grain-handling.json:272-277`) is never consumed at harvest because `estimateHarvestMoisture` returns null for a root profile (`crop-completion.ts:374-379`); correctly this avoids grain-moisture mispricing, but thin-skin/low-specific-gravity/poor-storability penalties for early lifting are absent, and `get_field_status` publishes no harvest-in/drydown forecast.

**Fix.** Add a symmetric early-harvest penalty in `potatoCureOutcome` (e.g., `daysBeforeMaturity` reducing storability and capping grade), publish a maturity/drydown forecast in `get_field_status`, and keep the root path free of grain moisture pricing.

- Positive regression: harvesting 10 days before maturity lowers storability/grade versus an in-window harvest.
- Negative regression: an in-window harvest with a good cure still earns US No.1 at full storability, and grain crops keep their existing moisture dock path.

## F-09 — Medium: 200 lb/ac N reference is advisory; `nitrogenStressFactor` unwired

**Finding.** `nitrogen_reference_lb_ac = 200` (`potato.json:103`) is used only by `catalog/economics.ts:127-135` for cost/pricing; N supply reaches yield via Liebig sufficiency in `applyCropNutrientUptake` (`crop-nutrients.ts:165-225`, potato baseline 252 kg N/ha at `nutrient-demand.ts:205`), not through the published helper `nitrogenStressFactor` (`yield.ts:97,177`), which has no engine caller (only public exports). Excess-N maturity delay/hollow-heart is not modeled.

**Fix.** Wire `nitrogenStressFactor` (or a documented equivalent) into `agronomy.ts#createAgronomySystem` quality/yield using applied-N ÷ crop reference, and add a bounded over-N maturity/hollow-heart grade penalty in potato grading.

- Positive regression: 100 lb/ac N lowers quality/lot value relative to 200 lb/ac split N; 200 lb/ac inside the uptake curve earns full N factor.
- Negative regression: crops/cases without a published reference remain neutral; existing Liebig uptake invariants still hold.

## F-10 — Low: spurious grain test weight and generic tuber stages on potato lots

**Finding.** `grainTestWeightBand('potato', …)` (`crop-quality.ts:864-883`) falls back to 56 lb/bu because the potato handling profile has `test_weight_lb_per_bu: null`; that value is stored on the potato lot (`crop-completion.ts:1151,1167`) and published by `readGrainLotQuality` even though it is meaningless for tubers. Stand stages use the generic `flowering`/`grain_fill` ladder (`phenology.ts:36-41`) instead of tuber stages; the Ky helper uses `tuber_initiation_bulking` only for water stress (`yield.ts:242`).

**Fix.** In `crop-completion.ts`, omit `testWeight` for root-weight lots (guard with `isRootWeightUnit`/handling class) and label potato stand stages/documented guide with tuber terms, keeping water-stress Ky keyed as-is.

- Positive regression: a potato lot has `testWeight === null` and a potato stage label; a corn lot still records its banded test weight.
- Negative regression: sale/grade math is unchanged for all crops (test weight was advisory for root lots).

## F-11 — Low: soil-temperature gate documented as 7.2 °C but implemented as 7 °C

**Finding.** The prompt's 7.2 °C gate is the potato GDD base (`potato.json:5`); the implemented soil-temperature gate is `PLANTING_SLOPES.potato.minSoilTempC = 7` (`timing-curves.ts:89`) with the comment "45 F (7 C)", consumed at `crop-completion.ts:528` and `crop-zones.ts:330`. This is document/constant drift, not a broken loop.

**Fix.** Either set `minSoilTempC: 7.2` to match the published gate (with a catalog/calibration note) or correct the prompt/doc wording to 7 °C; keep one authority for the gate.

- Positive regression: a 7.1 °C seedbed is rejected/penalized when the 7.2 °C gate is adopted.
- Negative regression: other crops' soil gates and potato GDD math are unchanged.

## Counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | F-02 |
| High | 3 | F-01, F-03, F-04 |
| Medium | 5 | F-05, F-06, F-07, F-08, F-09 |
| Low | 2 | F-10, F-11 |
