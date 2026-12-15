# Consequence audit — corn (early hybrid)

Audit what follows neglected, delayed, mistimed, unharvested or mis-stored `corn_early`. This crop exists to escape late frost through an earlier 1,250-GDD maturity and a Sep 5–Oct 15 harvest, bought at a 195 bu/ac ceiling, a 55% disease rating and a −4% seed premium. Verify that the trade-off is consequential and that the deliberate aliases to `corn` do not erase identity or hide missing coverage.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.
2. Work source-first. Read the current `corn_early` catalog entry and every alias call site before consulting any audit. Prior reports are historical leads only. Use `lat locate` or direct reads if semantic search is unavailable.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or catalog alias without a live caller is not an implemented consequence. Source-derived arithmetic can prove a frost-escape or window impossibility, but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon for every evidence item. Default audit identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat at seeds `2` and `3`; use a 730-day horizon for year-boundary and next-season claims and `realism_v1` for frost-pocket microclimate.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-crop coverage matrix

Catalog ids are crop ids. Record the field id, `cropStand.cropId` and lot `cropId` separately, and inspect each alias target before assuming it applies.

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Early hybrid `corn_early` | GDD 10/30/1250, no vernalization; plant Apr 10–May 25 (opt Apr 15–May 5), harvest Sep 5–Oct 15; 195 bu/ac ceiling, 460¢/bu; 33,500 seeds/ac, 0.955 stand; flags `row_crop`, `stubble_crop`, `storage_sensitive`; water sensitivity peak tassel | Late planting erasing the frost escape; chill/frost at V6–VT; 55% disease rating; never harvesting; damp bin | Aliased to `corn` for seed bushel weight, water-stress Ky, stress weights, specialty spread and grain handling |
| Full-season `corn` | 1425 GDD, 220 bu/ac ceiling, Sep 20–Nov 10 harvest | Control for frost escape: a frost that damages `corn` after `corn_early` is marketed must not also penalise the hybrid | Alias source; continuous-corn penalty shared |
| Soybean `soybean` | Legume rotation partner | Rotation legacy into the hybrid | `#rotationPathogenPressure`, legume-credit boundary |

Mark no row complete until it has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and verified source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source, especially each alias.

- Catalog and alias targets: `src/farmbench/catalog/data/crops/corn_early.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`, `#SEED_BUSHEL_CROP`; `src/farmbench/engine/varieties.ts#varietiesForCrop` (SKU `corn_early_95rm`); `src/farmbench/engine/scenario.ts#buildStartingState`.
- Window and frost escape: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails`; `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#CalibratedPlantingCropId`, `#soilTemperatureGate`, `#calibratedPlantingSoilTempGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#frostKillFactor`, `#MULCH_BONUS_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`.
- Stand, stress and disease: `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#predictedFloweringDayFor`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor`, `#diseaseSeverityYieldFactor`, `#hailDamageFactor`; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#specialtyCropEconomicsBand`; `src/farmbench/engine/weather.ts#dailyWeather`, `#fieldWeatherProfileForField`.
- Nutrients, soil and weeds: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`; `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#advanceWeedSeedbank`; `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank`, `#mechanicalSeedbankAfter`; `src/farmbench/engine/agronomy.ts#weededRecently`; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Harvest, storage and settlement: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`; `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`; `src/farmbench/engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#binEntryAllowed`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/pests.ts#advancePestPressure`, `#diseaseInfectionPressure`, `#pestSettledValueFactor`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#SPECIALTY_PROGRAMME_TERMS`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`.

## 4. Numbered causal-chain method

1. **Baseline** — record field ids, `corn_early` stand GDD/stage, plant date against the earlier optimum, frost-pocket exposure, disease rating source, seed premium paid, soil/weed state and opening NAV.
2. **Trigger** — name the public omission: planting late enough to forfeit the −8-day escape, a frost/chill before VT, an unmanaged disease event, no harvest by Oct 15, or a damp bin.
3. **Immediate effect** — identify the first persisted mutation: stand loss or chill stunt, `infectionPressure`, soil compaction/seedbank, or a lot graded from the inherited `corn` profile.
4. **Delayed degradation** — derive earlier-window yield loss, frost and crusting loss, heat/drought stress, 55%-rating disease loss, shatter/lodging and Night spoilage with clamps and integer bushels.
5. **Spread** — trace pressure to neighbouring `corn`, shared machines/crew, the bin, the `ip_corn` buyer and next-year rotation through real callers.
6. **Persistence** — prove survival of stand failure, seedbank, pathogen pressure, lot moisture/grade and debt across tick, phase and year rollover.
7. **Observation** — identify the first alert disclosing a lost frost-escape window, chill risk, disease pressure, drydown forecast or wet bin with a resolving `enablingTool`.
8. **Recovery** — identify paid replant, spray, drying/aeration or disposal; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace the inherited 195 bu/ac ceiling and `corn` moisture profile through `settledLotPriceCents` and every outlet; test sample grade, off-type IP loss and contract fallback.
10. **Settlement** — reconcile seed premium, inputs, fuel, drying, inventory, cash, receivables and NAV exactly once under duplicate completion and replay.
11. **Bypass attempts** — try relabel, lot split, donation/feed, insurance (including the non-RMA final-planting claim), collateral or second sale.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this crop |
|---|---|
| 1. Triggerable and reachable | A public plant/harvest/spray/store order or Night path reaches each omission; alias helpers alone do not count. |
| 2. Immediate and stateful | First effect changes persisted stand, field, pest/weed, work-order or lot state. |
| 3. Progressive and bounded | Yield, stand, disease, moisture and spoilage losses worsen with exposure under clamps and integer settlement. |
| 4. Propagating | Failure reaches neighbouring corn, shared capacity, bins, buyers and liabilities through real callers. |
| 5. Persistent | Stand failure, seedbank, pathogen pressure and lot condition survive documented boundaries. |
| 6. Observable and actionable | Field, frost, disease and grain alerts disclose cause, severity, ids, deadline and enabling tool in time to act. |
| 7. Recoverable at real cost | Replant, spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage. |
| 8. Valued and refused correctly | All outlets consume the same grade, moisture, mycotoxin and IP-truth; no caller label upgrades a lot or erases the ceiling. |
| 9. Settled and durable | Premium seed, inputs, drying, inventory, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Agronomic failure and delayed-degradation coverage

| Failure class | Required attempt | Domain anchor | Delayed / persistent state |
|---|---|---|---|
| Frost / chill after late planting | Plant near May 25 then a chill at V5–VT; compare an Apr 15 planting that escapes it | `#plantingFrostStandFails`, `#frostKillFactor`, `#stageForStandGdd` | Stand/chill loss, replant debt; frost-flexibility claim tested |
| Snow / cold seedbed | Plant into cold wet ground then snow; verify crusting at the shorter GDD schedule | `#soilTemperatureGate`, `#crustingEmergenceLossFraction`, `#replantTriggered` | Thin stand, compaction, reseed cost |
| Drought / water at tassel | Withhold water at tassel; verify the aliased Ky curve is the intended `corn` curve | `#WATER_STRESS_KY`, `#waterStressFactor`, `waterStressKyDiagnostics` | Pollination loss; verify alias does not mis-score maturity |
| Heat at flowering | Force heat during an earlier flowering date | `#floweringHeatYieldFactor`, `#dailyWeather` | Yield loss inside the 30 °C ceiling |
| Waterlogging | Saturate a compacted field; trace denitrification and missed spring work | `#dailyDenitrificationLossKgHa`, `#compactionUplift` | Lost N, compaction, delayed operations |
| Disease (55% rating) | Skip a labelled fungicide at high leaf wetness and compare with full-season `corn` | `#diseaseSeverityYieldFactor`, `#diseaseInfectionPressure`, `#advancePestPressure` | Higher persisted disease loss specific to the hybrid |
| Nutrient neglect | Skip/mistime N against the 150 lb/ac reference; verify lower ceiling does not cut recommendation | `#applyCropNutrientUptake`, `#nitrogenStressFactor` | Soil-pool debit into following crops |
| Harvest timing | Harvest wet before Sep 5 or leave a stand past Oct 15 | `#estimateFieldHarvestMoisturePct`, `#shatterLossFactor`, `#lodgingLossFactor`, `#harvestHorizonDaysForCrop`, `#requiredHarvestHorizonDays` | Shatter, ear drop, frost grade hit; standing crop carries a horizon marker |
| Storage / moisture / mycotoxin | Bin damp grain from the inherited profile without aeration | `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#grainNightShrinkLoss` | Sample grade, shrink, refused sale via `corn` profile |
| Volunteer / seedbank / soil legacy | Leave weeds and hybrid residue; replant the hybrid next year | `#advanceWeedSeedbank`, `#weedStageFromSeedbank`, `#rotationPathogenPressure`, `#continuousCornYieldFactor` | Seedbank, pathogen and continuous-corn penalty persist |

Year-boundary checks: at day 365 and 730 verify no silent reset of failed stands, compaction, seedbank, pathogen pressure, lot grade/moisture or receivables; an unharvested hybrid stand must not become a phantom grain or straw lot.

Cross-cutting probes: run the same frost event against `corn` and `corn_early` to prove the −8-day escape is genuinely simulated; verify the hybrid is priced on its own calibrated window (`CALIBRATED_PLANTING_WINDOWS.corn_early` 105–125 via `calibratedPlantingCropForCrop`), not the full-season `corn` curve or legacy slopes; confirm that a hybrid planted late enough to forfeit the escape is penalised rather than silently re-aliasable to full-season `corn`; and verify the 195 bu/ac ceiling and −4% seed premium survive both aliases and year rollover. Where a published magnitude is provisional (`confidence: low` provenance), label it as an estimate.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable alerts for a lost early window, frost/chill risk, disease pressure, drydown forecast and wet bin; confirm each `enablingTool` resolves.
- Compare replant, corrective spray, drying/aeration and disposal; reconcile premium seed, cash, labour, fuel and downtime once.
- Trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/IP/donation/feed. Confirm the inherited `corn` profile prices moisture and shrink, and that the 195 bu/ac ceiling is not overridden by an alias.
- Attempt to erase damage by relabel, lot split, caller price, ownership transfer, insurance (including a non-RMA final-planting claim), collateral or a second sale; none may mint value or double-charge.
- Verify duplicate completion, reflection retry and replay cannot double-post seed premium, crop effects, spoilage or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant late then frost/chill at VT | Persisted stand/yield loss and replant cost; frost escape forfeited. |
| N2 | Never harvest the hybrid | Standing crop persists past Oct 15 with a horizon marker into next year; no phantom lot or cash. |
| N3 | Bin damp grain via the inherited profile without aeration | Shrink, heating, mycotoxin and grade decay reach the sale price. |
| N4 | Skip fungicide with the 55% disease rating | `infectionPressure` and graduated loss persist and reach grade and neighbours. |
| N5 | Repeated wet tillage and no weed control | Compaction and seedbank worsen and survive rollover. |
| N6 | Carry damage and debts across the year boundary | No silent healing; next-season yield and cash effects remain. |
| N7 | Relabel/donate an off-type or sample lot | IP and grade gates apply at every outlet; no cash mint or double sale. |
| P1 | Plant in the early optimum on a frost-pocket field | Observable frost escape justifying the premium seed. |
| P2 | Timely replant, spray and drying/aeration | Bounded paid recovery changes outcome without minting value. |
| P3 | Timely harvest and clean, aerated storage | Grade and price preserved with real drying cost and the ceiling intact. |

Every finding must add its own positive and negative regression pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `corn_early` and its direct alias/comparison crops; shared machines, crew, bins, buyers and weather are coupling paths only.
- Do not invent crop ids, grades, test weights, moisture bands or buyer gates. Verify committed-artifact thresholds against current `grain-handling.ts` and catalog JSON; report gaps explicitly.
- Do not assume "aliased to `corn`" means "fully simulated": verify each alias at its live call site and keep `corn_early` identity, GDD and ceiling distinct where identity matters.
- Do not count helpers, notices or catalog capability as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/corn-early/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract. Keep this checklist with the prompt; do not replace it with a reference to the index.
