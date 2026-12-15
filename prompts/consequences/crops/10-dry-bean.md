# Consequence audit — dry bean

Audit what happens after a dry-bean stand is planted outside its window, is left unharvested through pod shatter, is harvested too wet, is over-dried or held in a hot bin, or is rejected for splits, foreign material or Sclerotinia/mycotoxin suspicion. Start from current source and catalog truth, not historical audit text or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read the current `dry_bean` catalog entry and implementation before consulting `prompt_results/`; prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, profile string or notice without a live caller is not an implemented consequence. A source-derived calculation can prove a drying/timing impossibility but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use a 730-day horizon for rotation/pathogen and year-boundary claims and `realism_v1` for zone/weather seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Catalog ids are crop ids. Field ids and lot ids are dynamic and must be taken from persisted state; do not invent them.

| Entity / current id | Required coverage | Failure, spread and recovery focus |
|---|---|---|
| Dry-bean stand `dry_bean` | Plant May 15–Jun 20, optimum May 25–Jun 5; 1,100 GDD at 10/30 °C; `storage_sensitive` | Pod shatter, frost, Sclerotinia pressure, severe-moisture gate near 22%, unharvested field memory |
| Sunflower predecessor stand `sunflower` | Shared Sclerotinia pathogen via `rotationPathogenPressure` | Disease pressure spread across a three-year rotation into dry beans |
| Buyer outlets `spot_elevator`, `coop_contract`, `food_hub` | Grade and moisture gates at every outlet | Split/foreign-material dock, sample grade on mycotoxin, wet-lot refusal, contract fallback |
| Bin/dryer (dynamic lot id) | `safeStorageMoisture`, drying air below 35 °C, wet holding clock | Hot-bin rot, shrink, `siloHeatingRisk`, over-drying heat damage |

Decide explicitly for every row: immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/dry_bean.json`; `src/farmbench/catalog/crops.ts#findCropDefinition`, `#SPECIALTY_CROP_IDS`, `#STORAGE_SENSITIVE_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#contaminationDowngrade`.
- Timing and stand: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#FLOWERING_HEAT_RULES`, `#CONTRACT_GATED_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/phenology.ts#createCropStand`, `#stageForStandGdd`, `#advanceStandDayWithClimate`.
- Disease and quality: `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#sclerotiniaTimingGrade`, `#dryBeanPodShatterLb`, `#DRY_BEAN_SHATTER_DEADLINE_DAY`, `#donAdjustedMycotoxinRisk`, `#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`, `#harvestQualityOverlay`, `#publishedTestWeightBandForCrop`; `src/farmbench/engine/pests.ts#diseaseInfectionPressure`, `#sclerotiniaDiseasePressure`; `src/farmbench/engine/agronomy.ts#pestPressureComponents`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`.
- Drying, storage and sale: `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#estimateDrying`, `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `#maxDryingAirTempCForCrop`, `#cropHeatDamageShare`, `#planDryerBatch`, `#grainNightShrinkLoss`, `#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#clampDryBeanHeatRecovery`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`, `#binMixingSpoilageShare`, `#siloHeatingRisk`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`.
- Dispatch and settlement: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record the `dry_bean` field id, stand stage/GDD, preceding crop and pathogen pressure, harvest/drying work orders, bins and opening NAV.
2. **Trigger** — name the reachable omission, late planting, skipped harvest, wet harvest, overheated dryer, hot bin or buyer rejection and the public action that can reach it.
3. **Immediate effect** — identify the first persisted stand, disease-pressure, grain-moisture, inventory, work-order or liability mutation.
4. **Delayed degradation** — derive pod-shatter loss, moisture gain, shrink, `binSpoilageLossBu`, mycotoxin/sample-grade risk and dock with bounds and integer settlement.
5. **Spread** — trace Sclerotinia from a sunflower predecessor, wet lots to shared bins via `binMixingSpoilageShare`, and rejected lots to buyers and cash through real callers.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary: failed stand, rotation pathogen pressure, hot-bin state, sample-grade lots and receivables.
7. **Observation** — identify the first status/alert that discloses disease pressure,pod set, harvest moisture, dryer temperature and bin heat before irreversible loss.
8. **Recovery** — identify the paid action: re-dry, aerate, recondition, re-grade, feed diversion or replant; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace moisture dock, splits/foreign material and sample grade through `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` at every outlet.
10. **Settlement** — reconcile inventory, shrink, drying, freight, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling, lot split, another buyer, donation, feed diversion, insurance or forced sale; every outlet must consume the same persisted moisture/grade/safety truth.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for dry beans |
|---|---|
| 1. Triggerable and reachable | Public planting, harvest, drying, storage and sale paths can reach every omission and failure; the `storage_sensitive` flag alone does not count. |
| 2. Immediate and stateful | First material effect changes persisted stand, pathogen-pressure, moisture, grade, work-order, inventory or liability state. |
| 3. Progressive and bounded | Pod shatter, shrink, bin spoilage and mycotoxin risk worsen with exposure under explicit clamps and integer pounds/bushels. |
| 4. Propagating | Sclerotinia, wet lots and rejected grades reach rotation successors, shared bins, buyers and cash through actual callers. |
| 5. Persistent | Failed stand, rotation pressure, hot-bin state, sample-grade lots and receivables survive their documented boundaries. |
| 6. Observable and actionable | Disease, pod-set, harvest-moisture, dryer and bin-heat alerts disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Re-drying, aeration, reconditioning and diversion are reachable, bounded and charged once without free full-value restoration. |
| 8. Valued and refused correctly | Every elevator/coop/food-hub outlet consumes the same moisture, grade and safety truth; no caller label upgrades a sample lot. |
| 9. Settled and durable | Seed, fuel, drying, freight, sale, receivable, liability and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season on the three-year rotation terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Pod-shatter, drying, Sclerotinia and storage consequences

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Wrong planting window | Plant before May 15 or after Jun 20; verify crusting, stand kill, replant economics and late frost/pod-fill loss. |
| Skipped harvest | Leave mature pods standing past Oct 20 and `DRY_BEAN_SHATTER_DEADLINE_DAY`; verify `dryBeanPodShatterLb` shatter/drop and that the field remains consequential next year with a horizon marker. |
| Wet harvest and hot bin | Harvest above 22% and hold warm; verify severe-moisture gate, shrink, `siloHeatingRisk` and sample-grade risk. |
| Overheated dryer | Run drying air above `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` (35 °C via `maxDryingAirTempCForCrop`); verify `cropHeatDamageShare` heat damage reaches grade and price. |
| Sclerotinia spread | Follow sunflower in the rotation and skip the fungicide window; verify `rotationPathogenPressure` reaches grade and buyer. |
| Mycotoxin/sample grade | Create a wet, warm lot with `mycotoxinRiskIndex`; verify refusal across every outlet, not just a notice. |

### Delayed degradation and spread

Prove or refute: late planting pushes pod fill into September frost and rain; skipped harvest past `DRY_BEAN_SHATTER_DEADLINE_DAY` leaves a consequential stand into the next crop year with `dryBeanPodShatterLb` loss; a wet lot gains moisture and shrinks through Night while `binMixingSpoilageShare` damages neighbouring lots; overheating above `maxDryingAirTempCForCrop` or `donAdjustedMycotoxinRisk` suspicion forces a sample grade; Sclerotinia pressure carries across the three-year rotation via `sclerotiniaTimingGrade`.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of failed stand, rotation pathogen pressure, hot-bin state, sample-grade lots, shrink and receivables. A new crop year must inherit the persisted dry-bean legacy.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable alert for planting deadline, soil temperature, disease pressure, pod set, harvest moisture, dryer temperature, bin heat and severity gate; verify `enablingTool` names resolve.
- Compare re-drying, aeration, reconditioning, re-grading, feed diversion and replant. Reconcile fuel, labour, shrink, freight, cash and residual damage.
- Trace `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` across `spot_elevator`, `coop_contract` and `food_hub`; a wet, split or sample lot must earn less everywhere.
- Attempt to erase damage by caller price, relabeling, lot split, year rollover, donation, feed diversion, insurance or a second sale. None may mint value, double-charge or leave stale references.
- Verify duplicate scheduler completion, reflection retry and replay cannot double-post moisture, shrink, spoilage, cash and NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant outside the window, then frost the pod-fill stand | Stand/quality consequences progress and stay observable; no silent reset. |
| N2 | Simply omit harvest of a mature crop | Pod shatter and field state persist into the next year; no free disappearance. |
| N3 | Harvest above 22% and hold in a hot, un-aerated bin | Shrink, heating and sample-grade consequences reach persisted state and outlets. |
| N4 | Run drying air above 35 °C or induce mycotoxin risk | `cropHeatDamageShare` and `donAdjustedMycotoxinRisk` refusal consume the same persisted truth; no premium relabel. |
| N5 | Follow sunflower and skip the fungicide window | Sclerotinia pressure propagates and downgrades the lot at every buyer. |
| N6 | Carry pathogen pressure and a sample lot across year rollover | No silent healing; next-season cost and field consequence remain. |
| N7 | Re-dry/recondition then resell | Bounded paid recovery changes outcome once without restoring free full value. |
| P1 | Plant on time with a clean rotation and timely fungicide | Better stand/grade and lower disease pressure for a real input cost. |
| P2 | Harvest at target moisture and dry below 35 °C | Higher grade/price with real fuel and shrink cost and no minting. |
| P3 | Sort and divert a sample lot lawfully | Disposal posts once, leaves no saleable lot and preserves liability truth. |

Every finding must add its own positive and negative pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `dry_bean` and its direct coupling paths; do not turn this into a general drying, rotation, labour or finance audit.
- Do not invent moisture gates, drying ceilings, cleaning actions or buyer gates; dynamic field/lot ids come from state.
- Distinguish catalog identity `dry_bean` from a dynamic stand, lot and work-order instance.
- Do not count a helper, flag or notice as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/dry-bean/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
