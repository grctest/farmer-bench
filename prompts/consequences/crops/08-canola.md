# Consequence audit — canola

Audit what follows neglected, delayed, mistimed, unharvested or mis-stored `canola` (spring type). A tiny 5.5 lb/ac seed rate, a low 0.65 stand fraction, `fs25_boosted` pollination, pod shatter and a small-seed self-heating bin define this crop, and the legume N credit explicitly does **not** apply to it. Verify each of these at its live call site rather than by oilseed category.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.
2. Work source-first. Read the current `canola` catalog entry, the rotation-credit predicate, the pollination boost and the small-oilseed storage/settlement code before consulting any audit. Prior reports are historical leads only. Use `lat locate` or direct reads if semantic search is unavailable.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or catalog flag without a live caller is not an implemented consequence. Source-derived arithmetic can prove a credit or window gap, but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon for every evidence item. Default audit identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat at seeds `2` and `3`; use 730 days for year-boundary claims and `realism_v1` for crusting and small-seed storage seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-crop coverage matrix

Catalog ids are crop ids. Record field id, `cropStand.cropId` and lot `cropId` separately, and verify the 5.5 lb/ac seed rate and 0.65 stand are not replaced by row-crop defaults.

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Canola `canola` | GDD 5/30/1100, no vernalization (spring type); plant Mar 15–Apr 15 (opt Apr 1–15), harvest Jul 25–Aug 15; 60 bu/ac ceiling, 1,050¢/bu; seed 5.5 lb/ac, 0.65 stand; N reference 80 lb/ac with **no legume credit**; flags `pollination_dependent` (`fs25_boosted`), `storage_sensitive`; water peak flowering; rotation interval 2 | Early frost/crusting on tiny seed; no hives; drought/heat at flowering; pod shatter and seed drop; never harvesting; damp self-heating bin; false legume credit after a legume | Hired hive; specialty oil buyer; following-crop rotation |
| Soybean `soybean` / alfalfa `alfalfa` / cover mix `cover_mix` | Legume credit sources | Preceding legume must **not** grant canola the credit or +2% rotation quality | `#rotationPathogenPressure`, legume-credit predicate |
| Sunflower `sunflower` | Oilseed comparison | Verify no broad "oilseed" rule leaks a credit or shared profile to canola | `#pollinationSensitivity`, grain-handling profile |

Mark no row complete until it has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and verified source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source, especially the negative legume-credit claim.

- Catalog and opening: `src/farmbench/catalog/data/crops/canola.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/drying.ts#grainHandlingCropIdFor`; `src/farmbench/catalog/grain-handling.ts`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#identityPreservedSettlementCents`, `#specialtyIdentityGates`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Window, stand and pollination: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails`; `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#soilTemperatureGate`, `#calibratedPlantingSoilTempGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#frostKillFactor`, `#floweringHeatYieldFactor`; `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#predictedFloweringDayFor`; `src/farmbench/engine/bees.ts#pollinationSensitivity`; `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`.
- Stress, nutrients and disease: `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor`, `#diseaseSeverityYieldFactor`, `#hailDamageFactor`; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#specialtyCropEconomicsBand`; `src/farmbench/engine/pests.ts#advancePestPressure`, `#diseaseInfectionPressure`, `#pestSettledValueFactor`; `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#advanceWeedSeedbank`; `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank`, `#mechanicalSeedbankAfter`; `src/farmbench/engine/agronomy.ts#weededRecently`; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Harvest, storage and settlement: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#headerMismatchOutcome`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#binEntryAllowed`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`.

## 4. Numbered causal-chain method

1. **Baseline** — record field ids, `canola` stand stage/GDD, seed rate debited, previous crop's legume status, hive arrangement, soil crust/compaction/`weedSeedbank`, N sufficiency and opening NAV.
2. **Trigger** — name the public omission: an early frost/crusted seedbed, no hives, drought/heat at flowering, no harvest by Aug 15, pod shatter, or a damp small-seed bin.
3. **Immediate effect** — identify the first persisted mutation: stand loss or crust failure, pollination shortfall, `infectionPressure`/seedbank, or a lot graded from the oilseed profile.
4. **Delayed degradation** — derive stand and Ky yield loss, shatter/seed drop, self-heating spoilage and grade decay under clamps and integer bushels.
5. **Spread** — trace pressure to neighbouring fields, the hired hive, shared machines/header, bins, specialty-oil buyers and the following rotation crop through real callers.
6. **Persistence** — prove survival of failed stands, seedbank, pathogen pressure, lot condition and debts across tick, phase and year rollover.
7. **Observation** — identify the first alert disclosing a crust/frost risk, drought, pollination opportunity, shatter risk or self-heating bin with a resolving `enablingTool`.
8. **Recovery** — identify paid replant, spray, drying/aeration or disposal; prove bounded once-only effect with residual damage and no phantom legume credit.
9. **Value and refusal** — trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/specialty-oil/donation/crush; test shatter-damaged, damp and off-type lots at the same truth and 1,050¢/bu.
10. **Settlement** — reconcile seed, N (no credit), hives, fuel, drying, inventory, cash, receivables and NAV exactly once under duplicate completion and replay.
11. **Bypass attempts** — try relabel, lot split, a fake legume credit, a fake specialty-oil label, caller price, donation/crush, insurance, collateral or a second sale.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this crop |
|---|---|
| 1. Triggerable and reachable | A public plant/harvest/spray/store/hive order or Night path reaches each omission; crusting and pollination cases must be reachable. |
| 2. Immediate and stateful | First effect changes persisted stand, pollination, field/pest, work-order or lot state. |
| 3. Progressive and bounded | Crust/stand, shatter, moisture and spoilage losses worsen with exposure under clamps and integer settlement. |
| 4. Propagating | Failure reaches neighbours, hives, shared capacity/header, bins, buyers and the following rotation crop through real callers. |
| 5. Persistent | Failed stand, seedbank, pathogen pressure, lot condition and debts survive documented boundaries. |
| 6. Observable and actionable | Crust/frost, drought, pollination and self-heating alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Replant, spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage. |
| 8. Valued and refused correctly | All outlets consume the same grade, moisture, shatter and specialty truth; no caller label upgrades a lot or adds a legume credit. |
| 9. Settled and durable | Seed, N (no credit), hive, fuel, drying, inventory, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season (two-year rotation) terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Agronomic failure and delayed-degradation coverage

| Failure class | Required attempt | Domain anchor | Delayed / persistent state |
|---|---|---|---|
| Frost after early planting | Plant near Mar 15 then frost on tiny seedlings | `#plantingFrostStandFails`, `#frostKillFactor`, `#stageForStandGdd` | Stand death, replant debt, voided coverage |
| Snow / crust on small seed | Plant into cold/cloddy ground then rain and snow; verify crusting loss | `#soilTemperatureGate`, `#calibratedPlantingSoilTempGate`, `#crustingEmergenceLossFraction`, `#replantTriggered` | Thin stand from 0.65 baseline, crust, compaction |
| Drought / water at flowering | Withhold water at flowering (peak) | `#WATER_STRESS_KY`, `#waterStressFactor`, `waterStressKyDiagnostics` | Flower/pod loss, observable stress |
| Heat at flowering | Force heat during flowering of a late planting | `#floweringHeatYieldFactor`, `#dailyWeather` | Yield loss within the 30 °C ceiling |
| Waterlogging | Saturate a compacted field; trace denitrification | `#dailyDenitrificationLossKgHa`, `#compactionUplift` | Lost N, compaction, missed work |
| Nutrient / no legume credit | Follow soybean/alfalfa and verify **no** credit or +2% bonus is applied | `#applyCropNutrientUptake`, `#nitrogenStressFactor`, `#rotationPathogenPressure` | Correct soil-pool debit; credit-leak finding if applied |
| Pests / disease / pollination | No hives at flowering; skip a labelled spray under humid conditions | `#pollinationSensitivity`, `#beeHazardYieldFactor`, `#diseaseInfectionPressure`, `#advancePestPressure` | Pollination shortfall, disease, neighbour pressure |
| Harvest timing / pod shatter | Leave pods standing past Aug 15 or set the combine too fast | `#shatterLossFactor`, `#combineLossFromSettings`, `#estimateFieldHarvestMoisturePct`, `#harvestHorizonDaysForCrop` | Seed drop, sprout/mould risk, standing crop with horizon marker |
| Storage / moisture / mycotoxin | Bin damp small seed into a warm lot; verify self-heating | `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#grainNightShrinkLoss` | Self-heating, sample grade, refused sale |
| Volunteer / seedbank / soil legacy | Leave weeds and residue; replant canola next year | `#advanceWeedSeedbank`, `#weedStageFromSeedbank`, `#rotationPathogenPressure` | Seedbank, pathogen pressure and rotation interval persist |

Year-boundary checks: at day 365 and 730 verify no silent reset of failed stands, compaction, seedbank, pathogen pressure, lot moisture/grade or receivables; an unharvested canola stand must not mint phantom inventory or phantom N credit.

Cross-cutting probes: follow soybean, alfalfa and `cover_mix` in turn and confirm none grants canola a legume N credit or +2% bonus; compare a hived and an unhived field under the same seed to prove the boosted pollination response is live; and confirm the 0.65 stand and 5.5 lb/ac seed rate bound the 60 bu/ac lot instead of a row-crop default. A broad oilseed-category credit match is a High finding.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable alerts for crust/frost, drought, pollination opportunity, pod-shatter risk and self-heating bin; confirm each `enablingTool` resolves.
- Compare replant, hive booking, corrective spray, drying/aeration and disposal; reconcile seed, N (no credit), hives, cash, labour, fuel and downtime once.
- Trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/specialty-oil/donation/crush; test shatter-damaged, damp and off-type lots at the same truth.
- Attempt to erase damage by relabel, lot split, a fake legume credit, a fake specialty-oil label, caller price, ownership transfer, insurance, collateral or a second sale; none may mint value or double-charge.
- Verify duplicate completion, reflection retry and replay cannot double-post seed, pollination, crop effects, spoilage or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant early into a crusted seedbed then frost | Persisted stand loss and replant cost; no free reset. |
| N2 | Never harvest the field | Standing crop persists past Aug 15 and into next year; no phantom lot or cash. |
| N3 | Leave pods then bin damp seed | Shatter, self-heating, sample grade and shrink reach the sale price. |
| N4 | No hives at flowering | Pollination shortfall persists and lowers realised yield. |
| N5 | Follow a legume and claim the N credit | No credit or +2% bonus is applied; a category-wide oilseed match is a finding. |
| N6 | Carry damage and debts across the year boundary | No silent healing; next-season rotation and cash effects remain. |
| N7 | Relabel a damp/off-type lot or fake specialty oil | Same refusal at every outlet; no cash mint or double sale. |
| P1 | Plant in the optimum fine seedbed with hives | Pollination boost and stand raise yield for real seed and hive cost. |
| P2 | Timely replant, spray and drying/aeration | Bounded paid recovery changes outcome without minting value. |
| P3 | Timely harvest and clean, aerated storage | Grade and price preserved with real drying cost and the true 0.65 stand. |

Every finding must add its own positive and negative regression pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `canola` and its legume/oilseed/rotation comparisons; hives, shared machines, bins, buyers and weather are coupling paths only.
- Do not invent crop ids, grades, test weights, moisture bands or buyer gates. Verify committed-artifact thresholds against current `grain-handling.ts` and catalog JSON; report gaps explicitly.
- Verify the negative claim that the legume credit does not apply by tracing the rotation-credit predicate to its live call site; a broad oilseed-category match is a High finding.
- Verify the `fs25_boosted` pollination response has a live caller, not a catalog-only claim.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/canola/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract. Keep this checklist with the prompt; do not replace it with a reference to the index.
