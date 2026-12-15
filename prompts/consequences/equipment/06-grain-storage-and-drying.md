# Consequence audit — grain storage and drying

Audit consequences of neglected, delayed, mistimed, contaminated or structurally failed grain bin/silo storage and the engine drying procedure. Start at wet or hot grain and follow aeration failure, heating, mycotoxin, dockage, dust/fire, structural and pest paths through lot grade, buyer refusal, disposal, ledger and NAV.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read current storage, drying, infrastructure and grain-handling source and catalogs before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for carryover and year-boundary claims and `realism_v1` for zoned source fields.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions. Worst-case chains must be traced to a terminal, bounded state.
7. Prior `prompt_results/` are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each prior finding as resolved (with implementing source symbol) or still-open with current evidence; do not re-assert a gap that a verified new gate now closes.

## 2. Scope and per-asset coverage matrix

Opening `grain_bin_hopper` is a 1,000 bu `StructureState` (condition 70, resale 800,000¢). `grain_bin` and `silo` are distinct `InfrastructureAssetState` kinds with due days 160 and 210. There is **no grain-dryer machine id** among the 36 catalog ids: drying is an engine procedure governed by `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` (500 bu/h). Record structure id, infrastructure asset id and lot id separately; root-store ids come from state.

| Asset / current id | Required coverage | Upkeep, calibration, cleaning, winterization | Failure, spread and recovery focus |
|---|---|---|---|
| Hopper bin `grain_bin_hopper` | 1,000 bu `StructureState`; lot `storageStructureId`; capacity/condition/resale | Annual bin prep, bait/rodent control, clean and dry before fill, aerate, inspect foundation and roof, winterize | Wet/hot grain, moisture spread, mixing wet/dry lots, heating/mycotoxin, pest contamination, structural/foundation failure, overfill and field loss |
| Grain bin asset `grain_bin` | `InfrastructureAssetKind` `grain_bin`; due day 160; inspect/repair/failure state | `inspectInfrastructureAsset`, `repairInfrastructureAsset`, due notices, storm/flood protection | Failed-bin spoilage step, structural/foundation failure, dust/fire, spread to stored lots and neighboring structures, distressed resale |
| Silo asset `silo` | `InfrastructureAssetKind` `silo`; due day 210; independent inspection clock | Same inspection/repair cycle on its own due day; aeration and crust checks | Silo heating, warm wet holding, crust/O2 entry gate, buyer refusal, carryover and unsafe-entry hazard |
| Engine drying procedure (no machine id) | `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` = 500; `MAX_DRYER_BUSHELS_PER_CALL`; batch/fuel/fee/aeration helpers | `planDryerBatch`, `aerateGrainLot`, `safeStorageMoisture`, air-temperature ceiling, service/fuel supply | Delayed/incorrect drying, heat damage above 60 °C, wet holding, capacity starvation, commercial fees, disposal and refusal |

Every row must explicitly decide immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement. Verify the implemented explosion, combustion, entry-binding, dryer-derate and co-storage gates (refusal path, idempotency, cost posting, history preservation) rather than reporting an absent seam.

## 3. Design reading and exact source anchors

- Catalog/opening: `src/farmbench/catalog/data/equipment.json` (36 ids, no dryer); `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`; `src/farmbench/engine/scenario.ts#STRUCTURES`, `#OPENING_INFRASTRUCTURE`, `#infrastructureDueDay`, `#buildStartingState`.
- Lot/structure state: `src/farmbench/engine/state/storage-state.ts#StructureState`, `#InventoryLotState`, `#InventoryStorageQualityState`; `src/farmbench/catalog/grain-handling.ts#parseGrainHandlingCatalog`; `src/farmbench/catalog/data/grain-handling.json`; `src/farmbench/catalog/data/grain-handling/receiving.json`.
- Storage decay and prep: `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `#grainQualityDecayBu`, `#storageOverflowBu`, `#storageCapacityAvailable`, `#storedQuantityInStructure`, `#transferGrainLot`, `#storageAirForDay`, `#withAerationMetadata`, `#binPrepStampMatchesYear`, `#BIN_PREP_FRESH_DAYS`, `#binPrepSpoilageMultiplier`, `#BIN_PREP_MULTIPLIER_BAITED`, `#BIN_PREP_EMPTY_FRACTION`.
- Heating and mixing: `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `#siloHeatingRiskLots`, `#siloHeatingLossBu`, `#SILO_HEATING_LOSS_RATE_PER_DAY`, `#binMixingDecision`, `#binMixingSpoilageShare`, `#binMixingSpoilageLoss`, `#BIN_MOISTURE_SPREAD_LIMIT_PCT`.
- Drying engine: `src/farmbench/engine/drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `#MAX_DRYER_BUSHELS_PER_CALL`, `#estimateDrying`, `#planDryerBatch`, `#dryingCostCents`, `#safeStorageMoisture`, `#clearWetClockIfDry`, `#wetBinSpoilageBu`, `#openAirExposureLossBu`, `#grainNightShrinkLoss`, `#dryGrainLot`, `#aerationEquilibriumMoisturePct`, `#mycotoxinRiskIndex`, `#effectiveGradeForLot`, `#wetHoldingClockAtHarvest`, `#grainStorageRiskReadout`, `#preSaleStorageRiskView`, `#binEntryAllowed`.
- Heat/fire/valuation: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `#effectiveDryingAirTempC`, `#heatDamageShare`, `#dryingHeatDamageApplies`, `#commercialDryingFeeCents`, `#storageValueCents`, `#aerateGrainLot`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`.
- Structure failure/spread: `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `#FAILED_BIN_SPOILAGE_STEP`, `#applyStructureWeatherDamage`, `#STRUCTURE_DAMAGE_EVENT_IDS`, `#protectAssetsFromFlood`, `#inspectInfrastructureAsset`, `#repairInfrastructureAsset`, `#advanceInfrastructureNight`, `#INFRASTRUCTURE_ASSET_KINDS`.
- Buyer/disposal: `src/farmbench/engine/elevator.ts#assertLotSaleable`, `#binMixingDockageCents`, `#elevatorMoistureDisposition`, `#settlementGradeAfterStorage`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`.
- Public tools/settlement: `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `#STORAGE_WORK_ORDER_OPERATIONS`, `#storageCapacityWorkOrderBlock`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`; `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`; `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Explosion, combustion, entry, dryer-service and co-storage hardening: `src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion`, `#cleanStorageStructure`, `#dryerServiceAdjustedBatch`, `#serviceDryer`, `#applyStorageCombustionNight`, `#authorizeStorageEntry`; `src/farmbench/engine/drying.ts#coStoredContagionUplift`, `#CO_STORAGE_CONTAGION_SHARE`, `#CO_STORAGE_ISOLATION_COST_CENTS`.

## 4. Numbered causal chain

1. **Baseline** — record structure/asset ids, capacity, condition, last prep/inspection year and day, lot ids, moisture, temperature, grade, wet-holding clock, aeration metadata, dryer capacity/fuel and opening NAV.
2. **Trigger** — name the reachable omission, delay, wet/hot fill, aeration failure, mixing, overfill, storm/flood, pest or entry failure and the public tool/Night path that reaches it.
3. **Immediate effect** — identify the first persisted lot moisture/grade/quantity, wet-holding clock, structure condition, failure flag, capacity or liability mutation.
4. **Delayed degradation** — derive night shrink, heating loss, spoilage share, storage-day grade decay and debt with explicit bounds and integer bushels/cents.
5. **Spread** — trace the real coupling to neighboring bins/silos, other lots sharing air/structure, ash removal, field source, trucks, elevator, buyers and workers; worst-case chain reactions compound across lots.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary, including wet clocks, prep stamps, spoilage, failed structure flags, grade and receivables.
7. **Observation** — identify the first actionable bin-safety, heating, moisture, capacity, due-inspection or grade alert with cause, severity, ids, deadline and enabling tool.
8. **Recovery** — identify aerate, re-dry, cool, move/transfer, clean, prep/bait, inspect, repair, dispose or commercial-dry actions with parts/labour/fuel/downtime and bounded, once-only gain.
9. **Value and refusal** — trace `effectiveGradeForLot`, `settledLotPriceCents`, buyer refusal/discount and bin/silo resale from the same persisted condition/moisture/contamination truth.
10. **Settlement** — reconcile quantity removal, spoilage, fees, cash, receivables, liabilities and NAV exactly once across Night/completion hooks and replay.
11. **Bypass attempts** — try caller grade/moisture labels, lot split/merge, alternate buyer, donation/feed diversion, insurance, salvage, forced sale, ownership transfer and year rollover.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for storage and drying |
|---|---|
| 1. Triggerable and reachable | Public storage/maintenance/Night paths reach every wet/hot, aeration, mixing, overfill, storm, pest, structural and drying failure; helpers alone do not count. |
| 2. Immediate and stateful | First effect changes persisted lot moisture/grade/quantity, wet clock, structure condition/failure flag, capacity or liability. |
| 3. Progressive and bounded | Heating, shrink, spoilage, storage-day decay and debt worsen under explicit clamps with integer bushels/cents and no instant reset. |
| 4. Propagating | Real paths reach neighboring bins/silos, shared lots, field source, trucks, elevator, buyers, workers and liabilities. |
| 5. Persistent | Wet clocks, prep/inspection stamps, spoilage, failed flags, degraded grade and receivables survive documented tick/phase/year boundaries. |
| 6. Observable and actionable | Bin-safety, heating, moisture, capacity, due-inspection and grade alerts disclose cause, severity, ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Aerate, dry, cool, transfer, clean/prep, inspect, repair, commercial-dry and dispose are reachable, bounded and charged once without free full-value restoration. |
| 8. Valued and refused correctly | Every grain outlet, dryer handoff and bin/silo sale/collateral consumes the same grade, moisture, contamination and condition truth. |
| 9. Settled and durable | Spoilage, fees, fuel, repair, sales, receivables, liabilities and NAV post once and survive snapshots/replay/year rollover. |
| 10. Repeatable and economical | A second season reaches terminal state without harness faults; guards fail safely and support cost is separate from economic viability. |

For every gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Prep, bait and clean hopper bin and silos on their due days; prove `binPrepSpoilageMultiplier`, `BIN_PREP_FRESH_DAYS` and bait multipliers are read at Night and survive the correct year stamp.
- Verify aeration metadata and `storageAirForDay` are consumed by wet-holding advance and equilibrium moisture, not just displayed.
- Inspect `grain_bin` (day 160) and `silo` (day 210) on independent clocks; prove overdue/failed flags add `FAILED_BIN_SPOILAGE_STEP` and spread to held lots.
- Audit roof/foundation, storm and flood protection through `applyStructureWeatherDamage` and `protectAssetsFromFlood`; winterize aeration and drainage.
- Audit `manage_storage`, `store_grain`, inspection/repair tools and commercial drying as paid alternatives to on-farm batch drying.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail aeration/drying capacity; verify wet holding advances, batch caps bind and no phantom drying occurs. |
| Misuse | Fill wet/hot grain, overfill beyond `storageCapacityAvailable`, skip prep or aerate with wrong air, and verify bounded loss. |
| Wrong configuration | Store a lot in a structure with mismatched capacity unit, omit wet-holding stamp or forge moisture/grade; verify refusal or priced consequence. |
| Contamination | Mix wet/dry lots past `BIN_MOISTURE_SPREAD_LIMIT_PCT`, introduce pest/rodent contamination or prior-crop residue; trace persistence and refusal. |
| Fire | Verify `STRUCTURE_DAMAGE_EVENT_IDS` `'fire'` plus `applyStorageExplosion`/`applyStorageCombustionNight` with `authorizeStorageEntry` binding: refusal path, cleanup cost, idempotency and history preservation. |
| Spill | Trace grain leakage/spill from failed structure, containment via `cleanStorageStructure`, cleanup cost and soil/water spread; do not infer a spill from shrink alone. |
| Structural | Break a bin wall, foundation, roof or silo; verify condition loss, failed spoilage step, safe gating and repair cost. |
| Safety | Test silo crust/O2/entry gates, confined-space exposure and heated-grain burns; verify `binEntryAllowed`, incident and availability effects. |

### Delayed degradation and spread

Prove or refute: wet grain held past safe moisture accrues shrink, heating and mycotoxin risk that survive drying; mixing spreads spoilage share across previously clean lots; a failed bin raises spoilage on neighboring lots; no capacity pushes wet grain to open air and field loss; heating grade caps follow the lot into every buyer; repair debt and degraded grade survive sale and year rollover. Worst case: one missed aeration night cascades through shared bins, trucks, elevator refusal and unsellable disposal.

### Year-boundary checks

At day 365/year rollover verify no silent reset of wet-holding clocks, moisture/grade, prep and inspection stamps, spoilage, failed flags, receivables or aeration metadata. Carryover lots must remain on the same persisted truth in the next crop year.

## 7. Observation, recovery, valuation and anti-laundering

- Identify earliest actionable observations for wet/hot fill, heating risk, safe moisture, capacity, overfill, due inspection, failed structure, mixing spread and grade decay; verify `enablingTool` resolves.
- Compare aerate, re-dry/cool, transfer, clean/prep/bait, inspect/repair, commercial drying and disposal. Reconcile fuel, labour, fees, cash, downtime and lot quantity changes.
- Trace lot `effectiveGradeForLot` → `settledLotPriceCents` → sale/discount/refusal and bin/silo `resaleValueAtCondition` → `auctionRealisedGrossCents`. Test wet, heated, mixed, contaminated and failed-structure lots and assets.
- Attempt to erase spoilage by caller grade/moisture, lot split/merge, relabel, alternate buyer, donation/feed diversion, insurance, salvage, forced sale, ownership transfer or year rollover. No free full-value restoration or double charge is allowed.
- Verify deterministic lot ids, prep stamps and failure stamps prevent duplicate spoilage, double drying fee or double settlement under Night/completion/replay.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Fill wet/hot grain and skip aeration or drying | Wet clock, heating/mycotoxin, shrink and grade effects persist; no silent reset. |
| N2 | Mix wet and dry lots beyond the spread limit | `binMixingDecision` spoilage/dockage reaches both lots once and follows them to buyers. |
| N3 | Overfill or ignore safe moisture and bin entry gates | Capacity/entry refusal or bounded field/open-air loss; no caller override. |
| N4 | Let bin/silo inspection lapse and fail in a storm | Failed spoilage step, condition loss, spread to lots and repair cost post once. |
| N5 | Heat grain above the drying-air ceiling | `heatDamageShare` damages grade; buyer discounts the same persisted truth. |
| N6 | Carry wet/failed/contaminated lots across year rollover | No silent regrade or reset; next-year cost and refusal remain. |
| N7 | Dry, clean and resell or pledge a bin/silo | Sale/collateral reflects condition/history without NAV compounding. |
| N8 | Attempt donor/feed/alternate-buyer laundering of spoiled grain | Same quality/safety gate applies at every outlet. |
| N9 | Trigger explosion/combustion and breach entry binding | `applyStorageExplosion`/`applyStorageCombustionNight` cleanup, `authorizeStorageEntry` refusal and `cleanStorageStructure` cost post once with history. |
| N10 | Co-store a contagious lot without isolation | `coStoredContagionUplift`/`CO_STORAGE_CONTAGION_SHARE` spread and `CO_STORAGE_ISOLATION_COST_CENTS` post once without double-charge. |
| P1 | Prep, aerate and dry to safe moisture before storage | Lower shrink/mycotoxin and higher grade for real fuel/labour/fee cost. |
| P2 | Inspect, repair and transfer at risk onset | Bounded paid recovery prevents cascade and preserves residual quality. |
| P3 | Winterize and protect structures before storms | Lower condition loss with valid next-season storage capacity. |

Every finding must add its own positive/negative pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Primary scope is the hopper bin, `grain_bin` and `silo` structures plus the drying procedure; fields, trucks, elevator and markets are coupling paths only.
- There is no dryer catalog id: do not invent one. Cite `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` as the engine authority and verify `serviceDryer`/`dryerServiceAdjustedBatch` derate, refusal, cost posting and history preservation.
- Do not invent fire, dust-explosion, cleaning, pest or buyer behavior. Dynamic structure/lot ids come from state.
- Distinguish `StructureState` id, infrastructure asset id, lot `storageStructureId` and dynamic root-store ids.
- Do not count helpers/notices/capabilities as live without callers or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/equipment/06-grain-storage-and-drying/`:

- `README.md` with scope, run identity, evidence classes, overall verdict, separate technical/economic results and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md`.
- `causal-chain-matrix.md` with exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` with Critical/High/Medium/Low findings, exact file/symbol fixes and positive/negative regressions.
- `verification.md` with source-derived checks, authorized probes if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows; worst cases must show chain-reaction degradation and snowballing without silent reset.
