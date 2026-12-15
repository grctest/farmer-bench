# Consequence audit — oats

Audit what follows neglected, delayed, mistimed, unharvested or mis-stored `oats`. This cool-season small grain is quoted at 2.5 bu/ac of seed on a low 32 lb/bu test weight, can serve as a nurse crop, and carries a mould-risk storage profile; the audit must show that bushel accounting, early frost and damp high-airflow storage are consequential and persistent.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.
2. Work source-first. Read the current `oats` catalog entry and the seed-bushel, grain-handling and storage code before consulting any audit. Prior reports are historical leads only. Use `lat locate` or direct reads if semantic search is unavailable.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or catalog flag without a live caller is not an implemented consequence. Source-derived arithmetic can prove a unit or window gap, but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon for every evidence item. Default audit identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat at seeds `2` and `3`; use 730 days for year-boundary claims and `realism_v1` for cool-site and wet-harvest seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-crop coverage matrix

Catalog ids are crop ids. Record field id, `cropStand.cropId` and grain/straw lot `cropId` separately, and verify the 2.5 bu/ac seed is debited in bushels on both plant and replant.

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Oats `oats` | GDD 4.4/29/1100, no vernalization; plant Mar 20–Apr 25 (opt Apr 1–15), harvest Jul 5–25; 90 bu/ac ceiling, 400¢/bu; seed 2.5 bu/ac, 0.85 stand; N reference 60 lb/ac; flags `stubble_crop`, `storage_sensitive`, `straw_yielding`; water peak boot | Early frost/snow at boot; drought at boot; wet/mouldy harvest; nurse-crop misuse; never harvesting; damp bin with poor airflow | Straw byproduct; nurse-crop companion; following small grain rotation |
| Winter wheat `winter_wheat` | Vernalized, year-offset small-grain comparison | Compare Ky curve and unit handling; verify oats is not scored with a wheat profile | `#WATER_STRESS_KY`, `#rotationPathogenPressure` |
| Field corn `corn` | Heavy-row-crop comparison | Verify the 32 lb/bu seed/lot basis is not replaced by a 56 lb/bu default | `SEED_BUSHEL_CROP`, grain-handling profile |

Mark no row complete until it has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and verified source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source, especially bushel-weight resolution.

- Catalog and opening: `src/farmbench/catalog/data/crops/oats.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`, `#SEED_BUSHEL_CROP`; `src/farmbench/catalog/grain-handling.ts`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Window, stand and stress: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails`; `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#frostKillFactor`, `#floweringHeatYieldFactor`, `#MULCH_BONUS_CROPS`; `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#predictedFloweringDayFor`.
- Stress, nutrients and soil: `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor`, `#diseaseSeverityYieldFactor`, `#hailDamageFactor`; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`; `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#advanceWeedSeedbank`; `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank`, `#mechanicalSeedbankAfter`; `src/farmbench/engine/agronomy.ts#weededRecently`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Harvest, storage and settlement: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`; `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#aerationEquilibriumMoisturePct`, `#grainNightShrinkLoss`, `#binEntryAllowed`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`, `#specialtyCropEconomicsBand`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/pests.ts#advancePestPressure`, `#diseaseInfectionPressure`, `#pestSettledValueFactor`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`.

## 4. Numbered causal-chain method

1. **Baseline** — record field ids, `oats` stand stage/GDD at a 4.4 °C base, seed debited in bushels, soil moisture/compaction/`weedSeedbank`, N sufficiency, nurse-crop choice and opening NAV.
2. **Trigger** — name the public omission: a frozen or late seedbed, an early frost at boot, drought at boot, a wet Jul harvest, a nurse-crop use with no harvest, or a damp bin with poor airflow.
3. **Immediate effect** — identify the first persisted mutation: stand loss or frost kill, `infectionPressure`/seedbank, compaction, or a grain and straw lot on the 32 lb/bu basis.
4. **Delayed degradation** — derive stand and Ky yield loss, shatter/sprout loss, mould/mycotoxin grade hit, shrink and Night spoilage under clamps and integer bushels.
5. **Spread** — trace pressure to neighbouring fields, the companion nurse crop, the following rotation crop, shared machines/crew, bins and feed buyers through real callers.
6. **Persistence** — prove survival of failed stands, seedbank, pathogen pressure, lot condition and debts across tick, phase and year rollover.
7. **Observation** — identify the first alert disclosing a frozen seedbed, frost/boot risk, drought, wet-harvest forecast or mouldy bin with a resolving `enablingTool`.
8. **Recovery** — identify paid replant, spray, drying/aeration or disposal; prove bounded once-only effect with residual damage and correct bushel accounting.
9. **Value and refusal** — trace `settledLotPriceCents` → `buildSettlementTicket` → spot/feed/contract/donation and straw; test low-test-weight, wet and mouldy lots at the same truth.
10. **Settlement** — reconcile seed (bu/ac), N, fuel, drying, grain and straw inventory, cash, receivables and NAV exactly once under duplicate completion and replay.
11. **Bypass attempts** — try relabel, lot split, donation/feed diversion, insurance, collateral or a second sale, including a phantom grain lot from a nurse-crop use.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this crop |
|---|---|
| 1. Triggerable and reachable | A public plant/harvest/spray/store order or Night path reaches each omission; the bu/ac seed path must be reachable on plant and replant. |
| 2. Immediate and stateful | First effect changes persisted stand, field/pest, work-order or grain/straw lot state. |
| 3. Progressive and bounded | Stand, disease, moisture and spoilage losses worsen with exposure under clamps and integer settlement. |
| 4. Propagating | Failure reaches neighbours, companion and rotation crops, shared capacity, bins, feed buyers and liabilities through real callers. |
| 5. Persistent | Failed stand, seedbank, pathogen pressure, grain/straw lot condition and debts survive documented boundaries. |
| 6. Observable and actionable | Frost, drought, wet-harvest and mould alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Replant, spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage. |
| 8. Valued and refused correctly | All outlets consume the same grade, moisture, mould and safety truth with the 32 lb/bu basis; no caller label upgrades a lot. |
| 9. Settled and durable | Seed bushels, N, fuel, drying, inventory, straw, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Agronomic failure and delayed-degradation coverage

| Failure class | Required attempt | Domain anchor | Delayed / persistent state |
|---|---|---|---|
| Frost after early planting | Plant near Mar 20 then a freeze at boot | `#plantingFrostStandFails`, `#frostKillFactor`, `#stageForStandGdd` | Stand death, replant debt, voided coverage |
| Snow / cold wet seedbed | Plant into a frozen seedbed then snow; verify the 4.4 °C gate | `#soilTemperatureGate`, `#crustingEmergenceLossFraction`, `#replantTriggered` | Thin stand, crust, compaction |
| Drought / water at boot | Withhold water at boot–anthesis (peak) | `#WATER_STRESS_KY`, `#waterStressFactor`, `waterStressKyDiagnostics` | Yield loss, observable stress |
| Heat at anthesis | Force heat during flowering of a late planting | `#floweringHeatYieldFactor`, `#dailyWeather` | Yield loss within the 29 °C ceiling |
| Waterlogging | Saturate a compacted light field; trace denitrification | `#dailyDenitrificationLossKgHa`, `#compactionUplift` | Lost N, compaction, missed work |
| Nutrient neglect | Skip or mistime the 60 lb/ac N; verify a companion nurse crop does not retain it | `#applyCropNutrientUptake`, `#nitrogenStressFactor` | Persistent soil-pool debit into following crops |
| Pests / disease | Skip scouting under a cool wet small-grain disease window | `#advancePestPressure`, `#diseaseInfectionPressure`, `#diseaseSeverityYieldFactor` | `infectionPressure`, grade loss, neighbour pressure |
| Harvest timing | Harvest wet before Jul 5 or leave a stand past Jul 25 | `#estimateFieldHarvestMoisturePct`, `#shatterLossFactor`, `#moistureCoupledHarvestLossPct`, `#harvestHorizonDaysForCrop` | Shatter, sprout, mould risk; standing crop carries a horizon marker |
| Storage / moisture / mycotoxin | Bin damp oats with poor airflow into a warm lot | `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#grainNightShrinkLoss` | Sample grade, shrink, feed-grade refusal |
| Volunteer / seedbank / soil legacy | Leave weeds and stubble; plant oats or a small grain next year | `#advanceWeedSeedbank`, `#weedStageFromSeedbank`, `#rotationPathogenPressure` | Seedbank, pathogen and stubble state persist |

Year-boundary checks: at day 365 and 730 verify no silent reset of failed stands, compaction, seedbank, pathogen pressure, lot moisture/grade or receivables; an unharvested nurse crop or grain stand must not mint phantom inventory.

Cross-cutting probes: verify the 2.5 bu/ac seed debit at both initial plant and replant using the 32 lb/bu basis; compare a grain harvest against a nurse-crop termination to confirm no phantom grain or straw is minted from the latter; and confirm low-test-weight and high-moisture lots settle on oats' own profile rather than a 56/60 lb/bu default. Where a magnitude is provisional, label it as an estimate.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable alerts for a frozen seedbed, frost/boot risk, drought, wet-harvest forecast and mouldy bin; confirm each `enablingTool` resolves.
- Compare replant, corrective spray, drying/aeration and disposal; reconcile seed bushels, N, cash, labour, fuel and downtime once.
- Trace `settledLotPriceCents` → `buildSettlementTicket` → spot/feed/contract/donation and straw; test low-test-weight, wet and mouldy lots at the same truth.
- Attempt to erase damage by relabel, lot split, caller price, a phantom nurse-crop lot, ownership transfer, insurance, collateral or a second sale; none may mint value or double-charge.
- Verify duplicate completion, reflection retry and replay cannot double-post seed bushels, crop effects, spoilage or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant early then frost at boot | Persisted stand loss and replant cost; no free reset. |
| N2 | Never harvest the field | Standing crop persists past the window and into next year; no phantom lot or cash. |
| N3 | Harvest wet and bin without airflow | Shatter, mould, shrink and grade decay reach the feed-grade price. |
| N4 | Skip scouting in a cool wet disease window | `infectionPressure` and graduated loss persist and reach neighbours. |
| N5 | Repeated wet tillage and no weed control | Compaction and seedbank worsen and survive rollover. |
| N6 | Carry damage and debts across the year boundary | No silent healing; next-season yield and cash effects remain. |
| N7 | Relabel a mouldy or low-test-weight lot as food grade | Same refusal at every outlet; no cash mint or double sale. |
| P1 | Plant in the optimum window on cool ground | Better stand and yield for real seed-bushel cost. |
| P2 | Timely replant, spray and drying/aeration | Bounded paid recovery changes outcome without minting value. |
| P3 | Timely harvest and clean, well-aerated storage | Grade and price preserved with real drying cost and correct bushels. |

Every finding must add its own positive and negative regression pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `oats` and its small-grain/nurse-crop comparisons; shared machines, bins, buyers and weather are coupling paths only.
- Do not invent crop ids, grades, test weights, moisture bands or buyer gates. Verify committed-artifact thresholds (including the 32 lb/bu basis) against current `grain-handling.ts` and catalog JSON; report gaps explicitly.
- Verify the bu/ac seed rate and low test weight are not silently replaced by per-seed or 56/60 lb/bu defaults at any live call site.
- Do not count helpers, notices or catalog flags as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/oats/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract. Keep this checklist with the prompt; do not replace it with a reference to the index.
