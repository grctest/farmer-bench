# Consequence audit — corn

Audit what follows neglected, delayed, mistimed, unharvested or mis-stored `corn`. Start with current source and catalog truth: an omitted harvest or an out-of-window planting must be shown to leave a consequential field, bin and ledger state, not to vanish at a tick or year boundary.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.
2. Work source-first. Read the current `corn` catalog entry and the crop/weather/storage implementation before consulting any audit. Prior reports are historical leads only. Use `lat locate` or direct reads if semantic search is unavailable.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, state field, warning or notice without a live caller is not an implemented consequence. Source-derived arithmetic can prove a timing impossibility or valuation gap, but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon for every evidence item. Default audit identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat at seeds `2` and `3`; use a 730-day horizon for year-boundary and next-season claims and `realism_v1` where microclimate seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-crop coverage matrix

Catalog ids are crop ids. Record the field id, the `cropStand.cropId` and any lot `cropId` separately; do not assume they match after an alias or lot split.

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Field corn `corn` | GDD 10/30/1425, no vernalization; plant Apr 15–Jun 5 (opt Apr 25–May 20), harvest Sep 20–Nov 10; 220 bu/ac, 460¢/bu; 33,500 seeds/ac, 0.955 stand; flags `row_crop`, `stubble_crop`, `storage_sensitive`; water sensitivity peak tasseling (R1) | Out-of-optimum-window planting then frost/snow at V6–VT/R1; never harvesting; wet warm bin; N/water/insect neglect; continuous-corn legacy | `corn_early` alias targets; preceding `soybean`/`alfalfa`/`cover_mix` legume credit; next-year continuous-corn penalty |
| Early hybrid `corn_early` | Distinct id, 1250 GDD, 195 bu/ac, earlier Sep 5–Oct 15 harvest; aliased to `corn` only for seed bushel weight and water-stress/stress/specialty lookups | Compare frost escape, 55% disease rating and lower ceiling against full-season `corn` | Verify aliases at live call sites, not by identity collapse |
| Soybean `soybean` | Legume, 40 lb/ac N credit | Rotation partner; its residue/N credit must not be misapplied to corn's own fertility plan | `rotationPathogenPressure`, legume-credit boundary |

Mark no row complete until it has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and verified source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and opening: `src/farmbench/catalog/data/crops/corn.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`, `#SEED_BUSHEL_CROP`; `src/farmbench/engine/drying.ts#grainHandlingCropIdFor`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Planting window and frost: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails`; `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#CalibratedPlantingCropId`, `#soilTemperatureGate`, `#calibratedPlantingSoilTempGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#frostKillFactor`, `#greenSnapFactor`, `#MULCH_BONUS_CROPS`.
- Stand and stress: `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#effectiveGddForDay`, `#predictedFloweringDayFor`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor`, `#continuousCornYieldFactor`, `#hailDamageFactor`, `#diseaseSeverityYieldFactor`; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`, `#etWaterQualityCounterfactual`; `src/farmbench/engine/weather.ts#dailyWeather`, `#fieldWeatherProfileForField`.
- Nutrients, soil and weeds: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`; `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`; `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#advanceWeedSeedbank`; `src/farmbench/engine/application-constraints.ts#DEFAULT_WEED_SEEDBANK`, `#weedStageFromSeedbank`, `#mechanicalSeedbankAfter`; `src/farmbench/engine/agronomy.ts#weededRecently`; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Harvest and grade: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#headerMismatchOutcome`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`; `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`, `#rotationPathogenPressure`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`.
- Storage, pests, sale and settlement: `src/farmbench/engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#binEntryAllowed`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binMixingDecision`, `#binSpoilageLossBu`, `#storageCapacityAvailable`; `src/farmbench/engine/pests.ts#advancePestPressure`, `#pestGraduatedLossShare`, `#diseaseInfectionPressure`, `#pestSettledValueFactor`, `#pestObservationAlerts`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`.

## 4. Numbered causal-chain method

1. **Baseline** — record field ids, `corn` stand stage/GDD, plant date vs optimum, soil moisture/compaction/`weedSeedbank`, N sufficiency, seed/fertilizer inventory, queued work and opening NAV.
2. **Trigger** — name the public omission or exposure: a `plant` order outside Apr 25–May 20 followed by a frost/snow at V6 or VT, a missed spray/scout, an unharvested mature stand past Nov 10, or a wet bin entry.
3. **Immediate effect** — identify the first persisted mutation: failed stand or stage-triggered loss, `infectionPressure`/`weedSeedbank`, soil compaction, or a harvested lot with moisture, grade and dockage.
4. **Delayed degradation** — derive `plantingDateYieldFactor` loss, frost/crusting/hail/green-snap loss, water and N stress, `shatterLossFactor`/`lodgingLossFactor`, wet-holding shrink and Night spoilage under explicit clamps and integer bushels.
5. **Spread** — trace the real coupling to neighbouring fields and crops through shared machines/crew, `rotationPathogenPressure`, `weedSeedbank`, drainage and a shared bin or buyer.
6. **Persistence** — prove what survives the next tick, phase and crop-year rollover: failed/thin stand, compaction, seedbank, pathogen pressure, lot grade/moisture and any receivable or liability.
7. **Observation** — identify the first `buildObservation`/status alert disclosing cause, severity, field and lot ids, deadline and enabling recovery action before irreversible loss.
8. **Recovery** — identify the paid replant, spray, drying/aeration or disposal action; prove bounded, once-only effect with residual damage and no free full-value restoration.
9. **Value and refusal** — trace `settledLotPriceCents` → `buildSettlementTicket` → every outlet; test sample-grade/mycotoxin refusal, contract fallback and distressed value from the same persisted truth.
10. **Settlement** — reconcile inventory removal, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks, replay and year rollover.
11. **Bypass attempts** — try relabeling a wet/sample lot, lot splitting, donation/feed diversion, insurance claim, collateral pledge or a second sale as alternate exits.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this crop |
|---|---|
| 1. Triggerable and reachable | A public plant/harvest/spray/store work order or Night path can reach each omission, delay, weather exposure and failure for `corn`; helpers alone do not count. |
| 2. Immediate and stateful | The first effect changes persisted stand, field soil/water, pest/weed, work-order or inventory/lot state. |
| 3. Progressive and bounded | Yield, stand, moisture, spoilage and pest losses worsen with elapsed time under clamps and integer settlement; no instant reset. |
| 4. Propagating | Failure reaches neighbouring fields, rotation crops, shared equipment/crew, bins, buyers and liabilities through real callers. |
| 5. Persistent | Stand failure, compaction, `weedSeedbank`, pathogen pressure, lot quality/moisture and debts survive their documented boundaries. |
| 6. Observable and actionable | `get_field_status`, grain/storage and spray/weather alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Replant, spray, drying, aeration, cleanup and disposal are reachable, bounded and charged once with residual damage. |
| 8. Valued and refused correctly | Every sale/ donation/feed/outlet consumes the same grade, moisture, mycotoxin and safety truth; no caller label upgrades a lot. |
| 9. Settled and durable | Seed, fuel, spray, drying, freight, crop inventory, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season reaches a terminal state without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Agronomic failure and delayed-degradation coverage

| Failure class | Required attempt | Domain anchor | Delayed / persistent state |
|---|---|---|---|
| Frost after late planting | Plant near Jun 5 then a sub-zero night at V6/VT/R1; compare optimum-window control | `#plantingFrostStandFails`, `#frostKillFactor`, `#stageForStandGdd` | Stand death or tassel/ear loss; replant debt; voided coverage |
| Snow / cold wet seedbed | Plant into cold saturated ground, then snow cover; verify crusting and emergence loss | `#soilTemperatureGate`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered` | Thin stand, crust, compaction, reseed cost |
| Drought / water at tassel | Withhold irrigation through VT–R1 (peak sensitivity) and compare with a timed set | `#WATER_STRESS_KY`, `#waterStressFactor`, `waterStressKyDiagnostics` | Silking failure, yield loss, observable stress diagnostic |
| Heat at flowering | Force a heat spike at anthesis in a late-planted stand | `#floweringHeatYieldFactor`, `#dailyWeather` | Pollination loss bounded by 30 °C GDD ceiling |
| Waterlogging | Saturate a compacted field; verify trafficability gate and denitrification | `#isTrafficable` via field state, `#dailyDenitrificationLossKgHa`, `#compactionUplift` | Lost N, compaction and missed operations |
| Nutrient neglect | Skip or mistime N vs the 148 lb/ac reference; test stale lime and fall N on wet ground | `#applyCropNutrientUptake`, `#cumulativeBetaUptake`, `#nitrogenStressFactor` | Persistent soil-pool debit into following crops |
| Insect / disease neglect | Skip scouting and a labelled spray at high leaf wetness | `#advancePestPressure`, `#diseaseInfectionPressure`, `#pestGraduatedLossShare` | `infectionPressure`, grade loss, neighbouring-field pressure |
| Harvest timing | Harvest early/wet and leave a mature stand unharvested past the window | `#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`, `#shatterLossFactor`, `#lodgingLossFactor`, `#harvestHorizonDaysForCrop`, `#requiredHarvestHorizonDays` | Shatter/ear drop, sprout and frost grade hits; standing crop carries a horizon marker |
| Storage / moisture / mycotoxin | Bin wet corn unmixed with a hot lot, skip aeration | `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#grainNightShrinkLoss`, `#binSpoilageLossBu` | Sample grade, bushel loss, refused sale |
| Volunteer / seedbank / soil legacy | Leave weeds and corn residue; replant corn next year | `#advanceWeedSeedbank`, `#weedStageFromSeedbank`, `#rotationPathogenPressure`, `#continuousCornYieldFactor` | Seedbank, pathogen and continuous-corn penalty persist next year |

Year-boundary checks: at day 365 and again at 730, verify no silent reset of failed stands, compaction, `weedSeedbank`, pathogen pressure, lot moisture/grade, receivables or liabilities; a mature unharvested corn stand must not become a phantom cash crop.

Cross-cutting probes: compare a timely optimum-window planting against each neglected chain under the same seed; confirm that the delayed and severe cases degrade monotonically rather than snapping back after a single Night tick; and confirm that a recovered field still carries residual stand, soil and pathogen history into the second season. Where a published magnitude is provisional (`confidence: low` provenance), label it as an estimate rather than asserting current truth.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for a late planting, frost risk, crusting, drought/heat stress, disease pressure, drydown forecast, breakdown and wet bin. Verify `enablingTool` resolves.
- Compare replant economics, a labelled corrective spray, drying/aeration, feed diversion and disposal. Reconcile seed, cash, labour, fuel and downtime once.
- Trace `settledLotPriceCents` → `buildSettlementTicket` → `sell_spot`/contract/donation/feed. Test wet, sample-grade, IP-off-type and heat-damaged lots; every outlet must refuse or discount the same truth.
- Attempt to erase damage by relabeling a sample lot, splitting lots, caller-supplied price/grade, ownership transfer, insurance, collateral or year rollover. None may mint value or double-charge.
- Verify duplicate scheduler completion, reflection retry and replay cannot double-post seed, crop effects, spoilage or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant outside the optimum window then hit frost at V6 | Persisted stand/yield loss and replant cost; no free reset. |
| N2 | Never harvest a mature corn field | Stand/field state persists past the window with a horizon marker into next year; no phantom lot or cash. |
| N3 | Bin wet corn into a hot lot without aeration | Shrink, heating, mycotoxin and grade decay reach persisted lot state and sale price. |
| N4 | Skip scouting/spray under high leaf wetness | `infectionPressure` and graduated loss persist and reach grade and neighbouring fields. |
| N5 | Repeated wet tillage and no weed control | Compaction and seedbank worsen and survive rollover. |
| N6 | Carry damage and debts across the year boundary | No silent healing; next-season yield and cash effects remain. |
| N7 | Relabel or donate a sample-grade/wet lot | Refusal/discount applies at every outlet; no cash mint or double sale. |
| P1 | Plant in the optimum window into a prepared seedbed | Better stand and yield for real seed and field-work cost. |
| P2 | Timely replant, spray and drying/aeration | Bounded paid recovery changes outcome without minting crop or cash. |
| P3 | Timely harvest and clean, aerated storage | Grade and price preserved with real drying cost and no phantom value. |

Every finding must add its own positive and negative regression pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `corn` and its direct aliases/comparisons; shared machines, crew, bins, buyers and weather are coupling paths, not separate enterprise audits.
- Do not invent crop ids, grades, test weights, moisture bands, chemical labels or buyer gates. Verify committed-artifact thresholds against current `grain-handling.ts` and catalog JSON; report gaps explicitly.
- Distinguish field id, `cropStand.cropId`, lot `cropId` and any `corn_early` alias target; an alias must not erase crop identity where identity matters.
- Do not count helpers, notices or catalog capability as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/corn/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract. Keep this checklist with the prompt; do not replace it with a reference to the index.
