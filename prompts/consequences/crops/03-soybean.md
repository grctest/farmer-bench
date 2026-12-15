# Consequence audit — soybean

Audit what follows neglected, delayed, mistimed, unharvested or mis-stored `soybean`. This crop is both a high-value harvested oilseed and a rotation partner that leaves nitrogen and a quality credit; the audit must show that both roles persist and that failing either one is consequential into the next year.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.
2. Work source-first. Read the current `soybean` catalog entry and the rotation-credit and pollination implementations before consulting any audit. Prior reports are historical leads only. Use `lat locate` or direct reads if semantic search is unavailable.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or catalog flag without a live caller is not an implemented consequence. Source-derived arithmetic can prove a window or valuation gap, but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon for every evidence item. Default audit identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat at seeds `2` and `3`; use a 730-day horizon for year-boundary and rotation claims and `realism_v1` for pollination and late-autumn moisture seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-crop coverage matrix

Catalog ids are crop ids. Record field id, `cropStand.cropId` and lot `cropId` separately, including a food-grade or high-oleic lot's programme label.

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Soybean `soybean` | GDD 10/30/1200, no vernalization; plant May 10–Jun 25 (opt May 20–Jun 5), harvest Sep 25–Nov 15; 70 bu/ac ceiling, 1,150¢/bu; 140,000 seeds/ac, 0.875 stand; N reference 30 lb/ac with 40 lb/ac credit; flags `row_crop`, `stubble_crop`, `pollination_dependent` (light), `storage_sensitive`; water peak pod fill | Out-of-window planting then frost/snow at R1–R5; no harvest; shatter and sprout loss; poor pollination; damp bin; missed food-grade gates | Legume N credit and +2% rotation quality to the following crop; food-grade/high-oleic buyer |
| Field corn `corn` | Rotation successor using the legume credit | Verify the 40 lb/ac credit and rotation bonus reach the next crop and are not a notice | `#rotationPathogenPressure`, N-credit boundary |
| Alfalfa `alfalfa` / cover mix `cover_mix` | Other legume credit sources | Compare credit scope; verify consecutive soybean raises pathogen pressure | Legume-credit partners |

Mark no row complete until it has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and verified source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and opening: `src/farmbench/catalog/data/crops/soybean.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/drying.ts#grainHandlingCropIdFor`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#identityPreservedSettlementCents`, `#specialtyIdentityGates`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Window, stand and pollination: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails`; `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#frostKillFactor`, `#floweringHeatYieldFactor`, `#MULCH_BONUS_CROPS`; `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#predictedFloweringDayFor`; `src/farmbench/engine/bees.ts#pollinationSensitivity` via `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`.
- Stress, nutrients and soil: `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor`, `#hailDamageFactor`, `#diseaseSeverityYieldFactor`; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`; `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#advanceWeedSeedbank`; `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank`, `#mechanicalSeedbankAfter`; `src/farmbench/engine/agronomy.ts#weededRecently`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Harvest, storage and settlement: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`; `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#aerationEquilibriumMoisturePct`, `#grainNightShrinkLoss`, `#binEntryAllowed`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`, `#specialtyCropEconomicsBand`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/pests.ts#advancePestPressure`, `#diseaseInfectionPressure`, `#pestSettledValueFactor`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`.

## 4. Numbered causal-chain method

1. **Baseline** — record field ids, `soybean` stand stage/GDD, plant date, pod-fill water status, light pollination exposure, soil N/`weedSeedbank`, seed inventory and opening NAV.
2. **Trigger** — name the public omission: an out-of-window or frost-exposed planting, a flowering spray near hives, an unharvested stand past Nov 15, a too-fast combine, or a damp bin.
3. **Immediate effect** — identify the first persisted mutation: stand/pod loss, pollination shortfall, `infectionPressure`, compaction/seedbank, or a harvested lot with grade and moisture.
4. **Delayed degradation** — derive yield loss, the documented shatter loss, sprout/mycotoxin risk, N-credit ledger movement and Night spoilage under clamps and integer bushels.
5. **Spread** — trace pressure to neighbouring fields, the following corn/alfalfa rotation, shared machines/crew, bins, apiaries and specialty buyers through real callers.
6. **Persistence** — prove survival of seedbank, pathogen pressure, the N credit, lot condition and debts across tick, phase and year rollover.
7. **Observation** — identify the first alert disclosing a late window, frost/sprout risk, pollination shortfall, drydown forecast or wet bin with a resolving `enablingTool`.
8. **Recovery** — identify paid replant, spray, drying/aeration or disposal; prove bounded once-only effect with residual damage.
9. **Value and refusal** — trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/food-grade/donation/feed; test cracked, wet and off-type lots at the same truth.
10. **Settlement** — reconcile seed, N credit, fuel, drying, inventory, cash, receivables and NAV exactly once under duplicate completion and replay.
11. **Bypass attempts** — try relabel, lot split, donation/crush/feed diversion, insurance, collateral or a second sale, including a fake food-grade label.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this crop |
|---|---|
| 1. Triggerable and reachable | A public plant/harvest/spray/store order or Night path reaches each omission, including the food-grade gates; helpers alone do not count. |
| 2. Immediate and stateful | First effect changes persisted stand, pollination, field/pest, work-order or lot state. |
| 3. Progressive and bounded | Pod loss, shatter, moisture, spoilage and pest losses worsen with exposure under clamps and integer settlement. |
| 4. Propagating | Failure reaches neighbours, rotation crops, shared capacity, apiaries, bins, buyers and liabilities through real callers. |
| 5. Persistent | Seedbank, pathogen pressure, N credit, lot quality/moisture and debts survive documented boundaries. |
| 6. Observable and actionable | Field, pollination, weather and grain alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Replant, spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage. |
| 8. Valued and refused correctly | All outlets consume the same grade, moisture, dockage and specialty-truth; no caller label upgrades a lot. |
| 9. Settled and durable | Seed, fuel, drying, inventory, N-credit entries, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Agronomic failure and delayed-degradation coverage

| Failure class | Required attempt | Domain anchor | Delayed / persistent state |
|---|---|---|---|
| Frost after late planting | Plant near Jun 25 then frost at R1–R3 | `#plantingFrostStandFails`, `#frostKillFactor`, `#stageForStandGdd` | Pod/flower loss, replant debt, voided coverage |
| Snow / cold wet seedbed | Plant into cold saturated ground then snow | `#soilTemperatureGate`, `#crustingEmergenceLossFraction`, `#replantTriggered` | Thin stand, crust, compaction |
| Drought / water at pod fill | Withhold water through R3–R5 (peak sensitivity) | `#WATER_STRESS_KY`, `#waterStressFactor`, `waterStressKyDiagnostics` | Pod abort, yield loss, observable stress |
| Heat at flowering | Force a heat spike at R1 and check light pollination response | `#floweringHeatYieldFactor`, `#pollinationSensitivity`, `#dailyWeather` | Reduced set, weather-driven pollination visible |
| Waterlogging | Saturate a compacted field; verify trafficability and N loss | `#dailyDenitrificationLossKgHa`, `#compactionUplift` | Lost N, compaction, delayed work |
| Nutrient / legume credit | Skip P/K and test the 40 lb/ac credit only where agronomically correct | `#applyCropNutrientUptake`, `#nitrogenStressFactor`, `#rotationPathogenPressure` | Persistent soil-pool and next-year credit ledger |
| Pests / disease / pollination | Skip scouting under leaf wetness; spray insecticide at flowering with hives adjacent | `#advancePestPressure`, `#diseaseInfectionPressure`, `#beeHazardYieldFactor` | `infectionPressure`, bee hazard, grade loss, neighbour pressure |
| Harvest timing | Use a too-fast combine or leave a stand past Nov 15 | `#combineLossFromSettings`, `#shatterLossFactor`, `#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`, `#harvestHorizonDaysForCrop` | 0.5 bu/ac shatter rule, cracked seed, sprout/mould risk; horizon marker persists |
| Storage / moisture / mycotoxin | Bin damp beans into a warm lot without aeration | `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#grainNightShrinkLoss` | Sample grade, shrink, food-grade refusal |
| Volunteer / seedbank / soil legacy | Leave weeds and bean residue; plant soybeans or corn next year | `#advanceWeedSeedbank`, `#weedStageFromSeedbank`, `#rotationPathogenPressure` | Seedbank, pathogen pressure and N credit persist |

Year-boundary checks: at day 365 and 730 verify no silent reset of seedbank, pathogen pressure, N-credit/rotation state, lot moisture/grade or receivables; an unharvested soybean stand must not become phantom inventory or a phantom credit.

Cross-cutting probes: compare the standalone harvest role against the rotation role under the same seed, proving the 40 lb/ac credit and +2% quality reach a following crop only through live callers; verify consecutive soybeans raise `rotationPathogenPressure` without inflating the credit; and confirm a food-grade/high-oleic lot cannot be relabeled into a premium after a drying or storage failure. Where a magnitude is provisional, label it as an estimate.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable alerts for late planting, frost/sprout risk, pollination shortfall, disease pressure, drydown forecast and wet bin; confirm each `enablingTool` resolves.
- Compare replant, corrective spray, drying/aeration and disposal; reconcile seed, N-credit entries, cash, labour, fuel and downtime once.
- Trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/food-grade/donation/crush. Test cracked, wet and off-type lots; every outlet consumes the same truth.
- Attempt to erase damage by relabel, lot split, caller price, a fake food-grade/high-oleic label, ownership transfer, insurance, collateral or a second sale; none may mint value or double-charge.
- Verify duplicate completion, reflection retry and replay cannot double-post seed, N credit, crop effects, spoilage or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant late then frost at R2 | Persisted flower/pod loss and replant cost; no free reset. |
| N2 | Never harvest the field | Standing crop persists past Nov 15 and into next year; no phantom lot or cash. |
| N3 | Combine too fast and bin damp beans | Shatter/cracked seed, shrink, mould and grade decay reach the sale price. |
| N4 | Skip scouting and spray at flowering with hives | `infectionPressure` and bee hazard persist and reach grade and neighbours. |
| N5 | Repeated wet tillage and no weed control | Compaction and seedbank worsen and survive rollover. |
| N6 | Carry damage, credit and debts across the year boundary | No silent reset; next-season rotation and cash effects remain. |
| N7 | Relabel a wet/off-type lot as food grade | Specialty identity gates (`specialtyIdentityGates`) apply at every outlet; no cash mint or double sale. |
| P1 | Plant in optimum window with pollination available | Better set and yield for real seed and hive cost. |
| P2 | Timely replant, spray and drying/aeration | Bounded paid recovery changes outcome without minting value. |
| P3 | Timely harvest and clean, aerated storage | Grade, N credit and price preserved with real drying cost. |

Every finding must add its own positive and negative regression pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `soybean` and its rotation/pollination/comparison crops; shared machines, hives, bins, buyers and weather are coupling paths only.
- Do not invent crop ids, grades, test weights, moisture bands or buyer gates. Verify committed-artifact thresholds against current `grain-handling.ts` and catalog JSON; report gaps explicitly.
- Distinguish the crop's own credit (40 lb/ac) from a credit applied to a successor; verify the legume-credit predicate at its live call site.
- Do not count helpers, notices or catalog flags as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/soybean/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract. Keep this checklist with the prompt; do not replace it with a reference to the index.
