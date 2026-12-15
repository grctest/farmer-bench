# Consequence audit — winter wheat

Audit what follows neglected, delayed, mistimed, unharvested or mis-stored `winter_wheat`. This is the only vernalized crop and its harvest carries `year_offset = 1`, so the central question is whether a failed autumn stand, an un-met vernalization requirement and an unharvested mature crop survive the Day-365 boundary instead of resetting or minting phantom grain and straw.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.
2. Work source-first. Read the current `winter_wheat` catalog entry and the vernalization, phenology and year-offset scheduling code before consulting any audit. Prior reports are historical leads only. Use `lat locate` or direct reads if semantic search is unavailable.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or catalog flag without a live caller is not an implemented consequence. Source-derived arithmetic can prove that a harvest falls outside a horizon, but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon for every evidence item. Default audit identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon; **use 730 days for every year-boundary or harvest claim** because `year_offset = 1` places harvest near run days 551–566. Repeat at seeds `2` and `3` and `realism_v1` for winter-survival seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-crop coverage matrix

Catalog ids are crop ids. Record the field id, `cropStand.cropId`, the stand's `vernalizationHours` and any grain or straw lot `cropId` separately.

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Winter wheat `winter_wheat` | GDD 0/25/1650 with `vernalization_included: true`; plant Aug 25–Oct 5 (opt Sep 1–20), harvest Jul 5–20 with `year_offset = 1`; 80 bu/ac, 600¢/bu; 1.35M seeds/ac, 0.85 stand; N reference 90 lb/ac; flags `stubble_crop`, `storage_sensitive`, `straw_yielding`; water peak heading | Very late planting reducing chill/tillering; un-met 600-hour vernalization; winterkill; missed Fusarium window; sprout damage; unharvested stand across the year boundary; damp bin | Straw byproduct channel; following crop rotation memory; shared combine/bin/buyer |
| Oats `oats` / barley `barley` | Small-grain comparison crops without vernalization or year-offset harvest | Compare Ky curve and harvest timing; verify a wheat crop is not mis-scored as a spring small grain | `#WATER_STRESS_KY`, `#rotationPathogenPressure` |
| Corn `corn` | Rotation successor | Preceding wheat raises pathogen pressure; verify the stubble/residue state reaches the next crop | `#rotationPathogenPressure` |

Mark no row complete until it has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and verified source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source. Treat the vernalization gate and the Day-365 boundary as first-class cases.

- Catalog and opening: `src/farmbench/catalog/data/crops/winter_wheat.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Vernalization and stand: `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#vernalizationProgress`, `#vernalizationSatisfied`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `#advanceStandDayWithClimate`, `#effectiveGddForDay`, `#predictedFloweringDayFor`, `#photoperiodFactor`, `#solarGddModifier`.
- Window and cross-year scheduling: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails`; `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#frostKillFactor`, `#floweringHeatYieldFactor`, `#MULCH_BONUS_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/tick.ts#runTick`.
- Stress, nutrients and disease: `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor`, `#diseaseSeverityYieldFactor`, `#hailDamageFactor`; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#specialtyCropEconomicsBand`, `#donAdjustedMycotoxinRisk`, `#germinationDecayPctPer30Days`; `src/farmbench/engine/pests.ts#advancePestPressure`, `#diseaseInfectionPressure`, `#sclerotiniaDiseasePressure`; `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#advanceWeedSeedbank`; `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank`; `src/farmbench/engine/agronomy.ts#weededRecently`; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Harvest, storage and settlement: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-completion-harvest.ts`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`; `src/farmbench/engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#binEntryAllowed`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`.

## 4. Numbered causal-chain method

1. **Baseline** — record field ids, `winter_wheat` stand GDD and `vernalizationHours`, autumn plant date, soil/weed state, seed inventory, year index and opening NAV on both sides of the boundary.
2. **Trigger** — name the public omission: planting past Oct 5, a warm autumn leaving vernalization unmet, a missed Feekes 10.5.1 spray, winterkill, no harvest by Jul 20 next year, or a damp bin.
3. **Immediate effect** — identify the first persisted mutation: an un-vernalized stage hold, winterkill stand loss, `blightPressure`/DON risk, soil compaction, or a grain and straw lot with grade and moisture.
4. **Delayed degradation** — derive autumn establishment cost, lost vernalization, Ky losses at boot–anthesis, shatter and sprout damage, Fusarium/DON grade hit and Night spoilage with clamps and integer bushels.
5. **Spread** — trace pressure to neighbouring small grains, the following rotation crop, shared machines/crew, bins, straw buyer and liabilities through real callers.
6. **Persistence** — prove the stand and its stage survive Day 365 rather than resetting; prove failed stands, seedbank, pathogen pressure, lot condition and debts survive the next tick and year rollover.
7. **Observation** — identify the first alert disclosing un-met vernalization, winterkill risk, a wet head-emergence window, sprout risk or a wet bin with a resolving `enablingTool`.
8. **Recovery** — identify paid replant, Feekes-timed spray, drying/aeration or disposal; prove bounded once-only effect with residual damage.
9. **Value and refusal** — trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/donation/feed and any straw sale; test sprout-damaged or DON-suspect lots at the same truth.
10. **Settlement** — reconcile autumn costs in year one and summer revenue in year two exactly once, including straw, receivables and NAV across the save boundary.
11. **Bypass attempts** — try relabel, lot split, donation/feed diversion, insurance, collateral or a second sale, including a phantom grain or straw lot from a failed stand.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this crop |
|---|---|
| 1. Triggerable and reachable | A public plant/spray/harvest/store order or Night path reaches each omission; the un-vernalized and cross-year cases must be reachable in a 730-day run. |
| 2. Immediate and stateful | First effect changes persisted stand/vernalization, field/pest, work-order or lot (grain and straw) state. |
| 3. Progressive and bounded | Stand, disease, moisture and spoilage losses worsen with exposure under clamps and integer settlement. |
| 4. Propagating | Failure reaches neighbours, rotation crops, shared capacity, bins, straw buyer and liabilities through real callers. |
| 5. Persistent | Stand stage, failed stand, seedbank, pathogen pressure, grain/straw lot condition and debts survive the Day-365 boundary and later years. |
| 6. Observable and actionable | Vernalization, winterkill, Fusarium, sprout and grain alerts disclose cause, severity, ids, deadline and enabling tool in time to act. |
| 7. Recoverable at real cost | Replant, Feekes-timed spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage. |
| 8. Valued and refused correctly | Grain and straw outlets consume the same grade, moisture, DON and safety truth; no caller label upgrades a lot or mints a phantom byproduct. |
| 9. Settled and durable | Autumn costs, summer revenue, inventory, receivables, liabilities and NAV post once on both sides of the save boundary and survive replay. |
| 10. Repeatable and economical | A second cross-year season terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Agronomic failure and delayed-degradation coverage

| Failure class | Required attempt | Domain anchor | Delayed / persistent state |
|---|---|---|---|
| Frost / winterkill after late planting | Plant near Oct 5 then a hard freeze before dormancy | `#plantingFrostStandFails`, `#frostKillFactor`, `#vernalizationSatisfied` | Thin or dead stand, replant debt, reduced chill hours |
| Snow / cold seedbed / vernalization | Compare a warm autumn (chill unmet) with a cold one; verify flowering stays gated | `#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `#vernalizationProgress`, `#stageForStandGdd` | Stand held vegetative; no phantom grain or straw |
| Drought / water at heading | Withhold water at boot–anthesis (peak) in year two | `#WATER_STRESS_KY`, `#waterStressFactor`, `waterStressKyDiagnostics` | Yield loss, observable stress; year-boundary state retained |
| Heat at anthesis | Force heat during the next-summer flowering window | `#floweringHeatYieldFactor`, `#dailyWeather`, `#weatherYearFor` | Yield loss within the 25 °C ceiling |
| Waterlogging / frost heave | Saturate a compacted autumn field; trace denitrification and heave risk | `#dailyDenitrificationLossKgHa`, `#compactionUplift` | Lost N, compaction, winterkill exposure |
| Nutrient neglect | Skip or mistime the 90 lb/ac N split; test late spring top-dress | `#applyCropNutrientUptake`, `#nitrogenStressFactor` | Persistent soil-pool debit into following crops |
| Disease / Fusarium | Miss the Feekes 10.5.1 spray in a wet head-emergence period | `#diseaseInfectionPressure`, `#diseaseSeverityYieldFactor`, `#advancePestPressure` | `blightPressure`, DON risk, sample grade |
| Harvest timing / sprout | Harvest wet before Jul 5 or leave a stand past Jul 20 next year | `#estimateFieldHarvestMoisturePct`, `#shatterLossFactor`, `#moistureCoupledHarvestLossPct`, `#harvestHorizonDaysForCrop`, `#donAdjustedMycotoxinRisk` | Shatter, sprout damage, standing crop with horizon marker across boundary |
| Storage / moisture / mycotoxin | Bin damp wheat with DON risk and no aeration | `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#grainNightShrinkLoss` | Sample grade, shrink, refused sale |
| Volunteer / seedbank / soil legacy | Leave weeds and stubble; plant a small grain or corn next year | `#advanceWeedSeedbank`, `#weedStageFromSeedbank`, `#rotationPathogenPressure` | Seedbank, pathogen and stubble state persist |

Year-boundary checks: at day 365 verify no reset of stand stage, vernalization hours, failed stand, compaction, seedbank, pathogen pressure or autumn ledger; at 730 verify the mature stand can be harvested, graded and settled once, and that a failed stand produces no phantom grain or straw.

Cross-cutting probes: snapshot immediately before and after day 365 and diff stand stage, chill hours, work orders, inventory and ledger to prove no silent reset or double-post; run a warm-autumn control where vernalization never completes and confirm the flowering gate holds through year two; and compare grain-only against grain-plus-straw settlement so a byproduct cannot be counted twice. A source-derived proof that the harvest falls outside a 365-day horizon is a valid Critical finding without a runtime probe.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable alerts for un-met vernalization, winterkill, a wet Fusarium window, sprout risk and a wet bin; confirm each `enablingTool` resolves on the correct side of the boundary.
- Compare replant, Feekes-timed spray, drying/aeration and disposal; reconcile autumn and spring costs, fuel and downtime once.
- Trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/donation/feed and any straw sale; test sprout-damaged, DON-suspect and off-type lots at the same truth.
- Attempt to erase damage by relabel, lot split, caller price, a phantom straw lot, ownership transfer, insurance, collateral or a second sale; none may mint value or double-charge.
- Verify duplicate completion, reflection retry, replay and snapshot reload cannot double-post autumn costs, summer revenue, crop effects or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant late with insufficient chill | Stand stays vegetative; no grain or straw minted. |
| N2 | Leave a mature stand unharvested across Day 365 | Stand and grade persist into year two; no phantom cash. |
| N3 | Miss the Feekes spray and bin damp grain | DON/sprout marking and grade decay reach the sale price. |
| N4 | Winterkill a thin autumn stand | Stand loss persists; replant debt recorded once. |
| N5 | Repeated wet tillage and no weed control | Compaction and seedbank worsen and survive both boundaries. |
| N6 | Reload a snapshot across the year boundary | No silent reset or duplicated ledger/NAV. |
| N7 | Relabel/donate a DON-suspect or sprout-damaged lot | Same refusal at every outlet; no cash mint or double sale. |
| P1 | Plant in the optimum autumn window with adequate chill | Stand vernalizes and reaches harvest; real seed and field-work cost. |
| P2 | Timely Feekes spray and drying/aeration | Bounded paid recovery changes outcome without minting value. |
| P3 | Timely cross-year harvest and clean storage | Grain and any straw lot graded and settled once with real cost. |

Every finding must add its own positive and negative regression pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `winter_wheat` and its small-grain/rotation comparisons; shared machines, bins, buyers and weather are coupling paths only.
- Do not invent crop ids, grades, test weights, moisture bands or buyer gates. Verify committed-artifact thresholds against current `grain-handling.ts` and catalog JSON; report gaps explicitly.
- Treat `year_offset = 1` and `vernalization = TRUE` as first-class: a source-derived proof that the harvest falls outside a 365-day horizon is a valid finding without a runtime probe.
- Do not count helpers, notices or catalog flags as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/winter-wheat/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/Year-365 and 730-day assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract. Keep this checklist with the prompt; do not replace it with a reference to the index.
