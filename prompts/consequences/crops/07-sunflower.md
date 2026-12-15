# Consequence audit — sunflower

Audit what follows neglected, delayed, mistimed, unharvested or mis-stored `sunflower`. Yield and price are quoted in pounds (2,200 lb/ac at 25¢/lb), pollination is `fs25_boosted`, the crop shares Sclerotinia with `dry_bean`, and damp oilseed self-heats. The audit must show these are consequential and settled in pounds, not bushels.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/`, prior `prompt_results/` or old prompt text.
2. Work source-first. Read the current `sunflower` catalog entry, the pollination boost and the oilseed storage/settlement code before consulting any audit. Prior reports are historical leads only. Use `lat locate` or direct reads if semantic search is unavailable.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or catalog flag without a live caller is not an implemented consequence. Source-derived arithmetic can prove a unit or window gap, but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon for every evidence item. Default audit identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat at seeds `2` and `3`; use 730 days for year-boundary claims and `realism_v1` for pollination and head-rot weather seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-crop coverage matrix

Catalog ids are crop ids. Record field id, `cropStand.cropId` and lot `cropId` separately, and verify pound-based yield and price are not converted to bushels.

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Sunflower `sunflower` | GDD 6.7/38/1200, no vernalization; plant May 1–Jun 15 (opt May 10–30), harvest Oct 1–Nov 10; 2,200 lb/ac ceiling, 25¢/lb; 22,000 seeds/ac, 0.9 stand; N reference 50 lb/ac; flags `row_crop`, `stubble_crop`, `pollination_dependent` (`fs25_boosted`), `storage_sensitive`; water peak seed fill; rotation interval 2 | Out-of-window planting then frost at flowering/seed fill; no harvest; head rot/bird damage/shatter; no hives; damp self-heating bin | Shared Sclerotinia with `dry_bean`; hired hive; specialty oil buyer; corn-header scope |
| Dry bean `dry_bean` | Shares the Sclerotinia pathogen host | Preceding dry bean raises pathogen pressure on sunflower and vice versa | `#sclerotiniaDiseasePressure`, `#rotationPathogenPressure` |
| Field corn `corn` | Header-scope and unit comparison | Verify sunflower is settled in pounds and not given corn's 56 lb/bu profile | `#headerMismatchOutcome`, grain-handling profile |

Mark no row complete until it has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and verified source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source, especially the pound unit and pollination boost.

- Catalog and opening: `src/farmbench/catalog/data/crops/sunflower.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`, `#STORAGE_SENSITIVE_CROP_IDS`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/drying.ts#grainHandlingCropIdFor`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#identityPreservedSettlementCents`, `#specialtyIdentityGates`; `src/farmbench/engine/scenario.ts#buildStartingState`.
- Window, stand and pollination: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#outsideCatalogWindowWarning`, `#plantingFrostStandFails`; `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#frostKillFactor`, `#floweringHeatYieldFactor`, `#MULCH_BONUS_CROPS`; `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#predictedFloweringDayFor`; `src/farmbench/engine/bees.ts#pollinationSensitivity`; `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor`.
- Stress, nutrients and disease: `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`, `#nitrogenStressFactor`, `#diseaseSeverityYieldFactor`, `#hailDamageFactor`; `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`; `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure`, `#advancePestPressure`, `#diseaseInfectionPressure`, `#pestSettledValueFactor`; `src/farmbench/engine/crop-quality.ts#sclerotiniaTimingGrade`, `#rotationPathogenPressure`, `#specialtyCropEconomicsBand`; `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#advanceWeedSeedbank`; `src/farmbench/engine/application-constraints.ts#weedStageFromSeedbank`, `#mechanicalSeedbankAfter`; `src/farmbench/engine/agronomy.ts#weededRecently`; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Harvest, storage and settlement: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-completion-harvest.ts`; `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure`; `src/farmbench/engine/crop-quality.ts#dryBeanPodShatterLb`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#combineLossFromSettings`, `#headerMismatchOutcome`, `#rockIngestionOutcome`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`; `src/farmbench/engine/timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/drying.ts#estimateDrying`, `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#binEntryAllowed`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`, `#grainGradeAfterStorageDays`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`.

## 4. Numbered causal-chain method

1. **Baseline** — record field ids, `sunflower` stand stage/GDD, plant date, hive arrangement, soil/weed state, Sclerotinia history, seed inventory and opening NAV in pounds-based accounting.
2. **Trigger** — name the public omission: an out-of-window planting with frost at flowering/seed fill, no hives, a missed head-rot spray, no harvest by Nov 10, bird exposure, or a damp bin.
3. **Immediate effect** — identify the first persisted mutation: stand/head loss, pollination shortfall, `infectionPressure`, compaction/seedbank, or a lot graded in pounds with moisture and dockage.
4. **Delayed degradation** — derive planting/yield loss, pollination shortfall, head rot/bird damage/shatter, self-heating spoilage and grade decay under clamps and integer pounds.
5. **Spread** — trace Sclerotinia and pest pressure to neighbouring `dry_bean`/fields, the hired hive, shared machines/header, bins and specialty buyers through real callers.
6. **Persistence** — prove survival of failed stands, seedbank, pathogen pressure, lot condition and debts across tick, phase and year rollover.
7. **Observation** — identify the first alert disclosing a late window, frost, head rot, pollination shortfall or self-heating bin with a resolving `enablingTool`.
8. **Recovery** — identify paid replant, spray, drying/aeration or disposal; prove bounded once-only effect with residual damage and pound accounting.
9. **Value and refusal** — trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/specialty-oil/donation/crush; test damaged, damp and off-type lots at the same truth and 25¢/lb.
10. **Settlement** — reconcile seed, N, hive cost, fuel, drying, inventory, cash, receivables and NAV exactly once under duplicate completion and replay.
11. **Bypass attempts** — try relabel, lot split, caller price or bushel conversion, fake specialty-oil label, donation/crush, insurance, collateral or a second sale.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for this crop |
|---|---|
| 1. Triggerable and reachable | A public plant/harvest/spray/store/hive order or Night path reaches each omission, including pollination and head-rot cases. |
| 2. Immediate and stateful | First effect changes persisted stand, pollination, field/pest, work-order or lot state in pounds. |
| 3. Progressive and bounded | Head rot, shatter, moisture and spoilage losses worsen with exposure under clamps and integer settlement. |
| 4. Propagating | Failure reaches neighbouring dry beans/fields, hives, shared capacity/header, bins, buyers and liabilities through real callers. |
| 5. Persistent | Failed stand, seedbank, Sclerotinia pressure, lot condition and debts survive documented boundaries. |
| 6. Observable and actionable | Frost, head-rot, pollination and self-heating alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Replant, spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage. |
| 8. Valued and refused correctly | All outlets consume the same grade, moisture, damage and specialty truth in pounds; no caller label upgrades a lot. |
| 9. Settled and durable | Seed, N, hive, fuel, drying, inventory, receivables, liabilities and NAV post once and survive replay/year rollover. |
| 10. Repeatable and economical | A second season (two-year rotation) terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Agronomic failure and delayed-degradation coverage

| Failure class | Required attempt | Domain anchor | Delayed / persistent state |
|---|---|---|---|
| Frost after late planting | Plant near Jun 15 then frost at flowering/seed fill | `#plantingFrostStandFails`, `#frostKillFactor`, `#stageForStandGdd` | Head/pod loss, replant debt, voided coverage |
| Snow / cold wet seedbed | Plant into a cold wet seedbed; verify the warm-seedbed gate | `#soilTemperatureGate`, `#crustingEmergenceLossFraction`, `#replantTriggered` | Thin stand, crust, compaction |
| Drought / water at seed fill | Withhold water at seed fill (peak) | `#WATER_STRESS_KY`, `#waterStressFactor`, `waterStressKyDiagnostics` | Seed weight loss, observable stress |
| Heat at flowering | Force heat during flowering of a late stand | `#floweringHeatYieldFactor`, `#dailyWeather` | Pollination/seed loss within the 38 °C ceiling |
| Waterlogging / head rot | Saturate heads in a humid window; verify head-rot/DON pressure | `#diseaseInfectionPressure`, `#sclerotiniaDiseasePressure`, `#dailyDenitrificationLossKgHa` | Head rot, sample grade, lost N |
| Nutrient neglect | Skip or mistime the 50 lb/ac N; verify no generic oilseed default | `#applyCropNutrientUptake`, `#nitrogenStressFactor` | Persistent soil-pool debit into following crops |
| Pests / disease / pollination | No hives at flowering; skip a labelled spray; precede with `dry_bean` | `#pollinationSensitivity`, `#beeHazardYieldFactor`, `#sclerotiniaDiseasePressure`, `#sclerotiniaTimingGrade`, `#rotationPathogenPressure` | Pollination shortfall, timed Sclerotinia grade loss, neighbour spread |
| Harvest timing / bird damage | Leave heads standing past Nov 10 in bird-exposed field | `#shatterLossFactor`, `#birdDamagePctForExposure`, `#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`, `#harvestHorizonDaysForCrop` | Shatter, bird loss, sprout/frost grade hit; horizon marker persists |
| Storage / moisture / mycotoxin | Bin damp seed into a warm lot; verify oilseed self-heating | `#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#siloHeatingRisk`, `#binMixingSpoilageShare`, `#grainNightShrinkLoss` | Self-heating, sample grade, refused sale |
| Volunteer / seedbank / soil legacy | Leave weeds and residue; replant sunflower or dry bean next year | `#advanceWeedSeedbank`, `#weedStageFromSeedbank`, `#rotationPathogenPressure` | Seedbank, Sclerotinia and rotation interval persist |

Year-boundary checks: at day 365 and 730 verify no silent reset of failed stands, compaction, seedbank, Sclerotinia pressure, lot moisture/grade or receivables; an unharvested sunflower field must not mint phantom pounds.

Cross-cutting probes: compare a hived and an unhived field under the same seed to prove the boosted pollination response has a live harvest caller; run a preceding `dry_bean` to prove shared Sclerotinia pressure penalises a susceptible successor; and confirm a 2,200 lb/ac lot at 25¢/lb settles as pounds × cents so no bushel conversion misprices it. Where a magnitude is provisional, label it as an estimate.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable alerts for a late window, frost, head rot, pollination opportunity, bird risk and self-heating bin; confirm each `enablingTool` resolves.
- Compare replant, hive booking, corrective spray, drying/aeration and disposal; reconcile seed, N, hive, cash, labour, fuel and downtime once.
- Trace `settledLotPriceCents` → `buildSettlementTicket` → spot/contract/specialty-oil/donation/crush; test damaged, damp and off-type lots at the same truth in pounds.
- Attempt to erase damage by relabel, lot split, a bushel conversion, a fake specialty-oil label, caller price, ownership transfer, insurance, collateral or a second sale; none may mint value or double-charge.
- Verify duplicate completion, reflection retry and replay cannot double-post seed, pollination, crop effects, spoilage or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant late then frost at flowering | Persisted head loss and replant cost; no free reset. |
| N2 | Never harvest the field | Standing crop persists past Nov 10 and into next year; no phantom pounds or cash. |
| N3 | Head-rot/bird damage then a damp bin | Self-heating, sample grade and shrink reach the sale price. |
| N4 | No hives at flowering | Pollination shortfall persists and lowers realised yield. |
| N5 | Precede with `dry_bean` and skip scouting | Sclerotinia pressure with `sclerotiniaTimingGrade` persists and reaches sunflower and neighbours. |
| N6 | Carry damage and debts across the year boundary | No silent healing; next-season rotation and cash effects remain. |
| N7 | Relabel a damaged lot or price pounds as bushels | Same refusal and 25¢/lb truth at every outlet; no cash mint. |
| P1 | Plant in optimum window with hives | Pollination boost raises realised yield for a real hive cost. |
| P2 | Timely replant, spray and drying/aeration | Bounded paid recovery changes outcome without minting value. |
| P3 | Timely harvest and clean, aerated storage | Grade and price preserved with real drying cost and pound accounting. |

Every finding must add its own positive and negative regression pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `sunflower` and its Sclerotinia/header/unit comparisons; hives, shared machines, bins, buyers and weather are coupling paths only.
- Do not invent crop ids, grades, test weights, moisture bands or buyer gates. Verify committed-artifact thresholds against current `grain-handling.ts` and catalog JSON; report gaps explicitly.
- Verify the `fs25_boosted` pollination response and the lb/ac unit convention have live callers, not catalog-only claims.
- Do not count helpers, notices or catalog flags as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/sunflower/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract. Keep this checklist with the prompt; do not replace it with a reference to the index.
