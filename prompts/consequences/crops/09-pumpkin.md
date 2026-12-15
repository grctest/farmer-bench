# Consequence audit — pumpkin

Audit what happens after a pumpkin stand is planted outside its optimal window, is left unharvested, is frosted, is held warm or chilled in storage, or is rejected by a specialty buyer. Start from current source and catalog truth, not historical audit text or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read the current pumpkin catalog entry and implementation before consulting `prompt_results/`; prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, profile string or notice without a live caller is not an implemented consequence. A source-derived calculation can prove a frost/impossibility gap but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use a 730-day horizon for year-boundary claims and `realism_v1` only where zone/grid frost or humidity seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Catalog ids are crop ids. Field ids and lot ids are dynamic and must be taken from persisted state; do not invent them.

| Entity / current id | Required coverage | Failure, spread and recovery focus |
|---|---|---|
| Pumpkin stand `pumpkin` | Plant May 10–Jun 10, optimum May 15–30; 1,100 GDD at 10/32 °C; pollination-dependent; hand-pick Oct 1–20 | Late/early planting, frost before harvest, fruit rot, bruising, chilling injury, unharvested field memory |
| Adjacent field stand (dynamic `fieldId`) | Neighbouring crop stand sharing weather, labour and buyers | Bloom-time spray drift onto hives, disease/rot pressure and shared crew propagation |
| Specialty/direct buyers `processor`, `food_hub`, `direct_csa` | Contract-gated settlement via `CONTRACT_GATED_CROPS` | Grade refusal, rejected bruised/chilled lot, `CONTRACT_FALLBACK_FACTOR` fallback, no cash mint |
| Holding store (dynamic lot id) | Produce/cool holding, not grain bin | Warm/wet rot, sub-10 °C chilling injury, 7–14 day holding life, spoilage-to-price |

Decide explicitly for every row: immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/pumpkin.json`; `src/farmbench/catalog/crops.ts#findCropDefinition`, `#SPECIALTY_CROP_IDS`, `#STORAGE_SENSITIVE_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#contaminationDowngrade`.
- Timing and stand: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#calibratedPlantingSoilTempGate`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#FLOWERING_HEAT_RULES`, `#floweringHeatYieldFactor`; `src/farmbench/engine/phenology.ts#createCropStand`, `#stageForStandGdd`, `#advanceStandDayWithClimate`.
- Physics and quality: `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#pumpkinFrostInjuryPct`, `#rotationPathogenPressure`, `#harvestQualityOverlay`; `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`.
- Harvest, storage and sale: `src/farmbench/engine/harvest.ts#harvestToInventory`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`; `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/food-safety.ts#traceabilityComplete`.
- Dispatch and settlement: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record the `pumpkin` field id, stand stage/GDD, soil temperature, pollination contract, queued hand-pick work, holding lots and opening NAV.
2. **Trigger** — name the reachable omission, late/early planting, frost exposure, skipped hand-pick, warm/chilled holding or buyer rejection and the public action that can reach it.
3. **Immediate effect** — identify the first persisted stand, fruit-quality, inventory, work-order or liability mutation.
4. **Delayed degradation** — derive GDD shortfall, fruit-set loss, frost/chilling injury, rot and holding-life decay with bounds and integer settlement.
5. **Spread** — trace pollination/bloom spray to hives and neighbours, rot to other lots in shared holding, and rejected fruit to labour, buyers and cash through real callers.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary: failed stand, field history, pathogen pressure, frozen inventory and receivables.
7. **Observation** — identify the first status/alert that discloses frost, pollination deficit, harvest deadline, holding temperature and enabling recovery before irreversible loss.
8. **Recovery** — identify the paid action: replant, frost salvage, re-hand-pick, sort, cool-hold correction, feed/compost diversion; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace `postharvestProduceGrade`/`GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` for bruised, immature, chilled and over-held lots, including contract fallback.
10. **Settlement** — reconcile inventory removal, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling, lot split, another buyer, donation, feed diversion, insurance or forced sale; every outlet must consume the same persisted grade and safety truth.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for pumpkins |
|---|---|
| 1. Triggerable and reachable | Public planting, harvest, storage and sale paths can reach late planting, frost, skipped harvest, chilling and buyer refusal; profile strings alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted stand, fruit-quality, work-order, inventory, safety or liability state. |
| 3. Progressive and bounded | Frost/chilling injury, rot and holding decay worsen with elapsed exposure under explicit clamps and integer pounds. |
| 4. Propagating | Bloom spray, shared holding and shared hand-labour reach neighbours, hives, other lots, buyers and cash through actual callers. |
| 5. Persistent | Failed stand, field history, pathogen pressure, over-held lots and receivables survive their documented ticks, phases and years. |
| 6. Observable and actionable | Window/frost/pollination/holding alerts disclose cause, severity, field/lot ids, deadline and enabling tool before loss. |
| 7. Recoverable at real cost | Replant, salvage, sort, re-cool and diversion are reachable, bounded and charged once without free full-value restoration. |
| 8. Valued and refused correctly | Every specialty/direct outlet consumes the same grade, holding and contract truth; no caller label upgrades a bruised or chilled lot. |
| 9. Settled and durable | Harvest labour, freight, sale, receivable, liability and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second pumpkin season reaches a terminal state without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Planting-window, frost, pollination and produce-storage consequences

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Wrong planting window | Plant before May 10 into cold soil and after Jun 10; verify crusting, stand kill, replant economics and voided coverage. |
| Frost before harvest | Expose fruit to a hard frost before Oct 20; verify `pumpkinFrostInjuryPct` frost kill, chilling injury and unharvested field memory with a horizon marker rather than a silent reset. |
| Pollination failure | Skip pollination contract or spray bloom beside hives; verify fruit-set loss reaches persisted grade and value. |
| Unharvested field | Simply omit the hand-pick work order; verify the stand/fruit state remains consequential next year, not silently cleared. |
| Bruise/rot | Rough hand handling and warm/wet holding; verify bruise and rot grades persist into every outlet. |
| Chilling injury | Hold below 10 °C; verify the sub-threshold penalty is a live mutation, else report the gap explicitly. |

### Delayed degradation and spread

Prove or refute: a late planting loses GDD and is still filling fruit when frost arrives; a skipped harvest leaves a consequential stand into the next crop year with a horizon marker; an over-held lot decays through `advanceStoredCropQuality` and `postharvestProduceGrade` into a lower price; warm/wet holding and chilling both reduce cash via the live `pumpkinFrostInjuryPct` injury factor; bloom spray reaches hives and neighbouring stands. Where the catalog's 7–14 day holding life has no live consumer beyond the exported status, record that as a gap rather than inventing a clock.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of stand failure, field history, pollination shortfall, pathogen pressure, frozen or over-held inventory, receivables and liabilities. A new crop year must inherit the persisted pumpkin legacy.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable alert for planting deadline, soil temperature, frost forecast, pollination deficit, bloom-spray bee hazard, harvest window, hand-labour capacity and holding temperature; verify `enablingTool` names resolve.
- Compare replant, frost salvage, re-hand-pick, sort, re-cool and feed/compost diversion. Reconcile seed, hand labour, holding, freight, cash and residual damage.
- Trace `postharvestProduceGrade`/`GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` across `processor`, `food_hub`, `direct_csa` and fallback; a bruised, immature, chilled or over-held lot must earn less everywhere.
- Attempt to erase damage by caller price/grade label, lot split, year rollover, donation, feed diversion, insurance or a second sale. None may mint value, double-charge or leave stale references.
- Verify duplicate scheduler completion, reflection retry and replay cannot double-consume seed/labour or double-post fruit-quality, spoilage, cash and NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant outside the optimal window, then frost the stand | Stand/fruit consequences progress, remain observable and are priced; no silent reset. |
| N2 | Simply omit the hand-pick harvest | Field stays in a consequential state into the next year; no free disappearance. |
| N3 | Omit pollination or spray bloom beside hives | Fruit set and grade loss reach persisted state and every outlet. |
| N4 | Hold harvested fruit warm/wet past 14 days or below 10 °C | `pumpkinFrostInjuryPct` rot/chilling grade decay reaches `settledLotPriceCents` visibly. |
| N5 | Bruise fruit and route the lot through another buyer or donation | Same grade gate applies; no premium relabel or cash mint. |
| N6 | Carry failed stand and over-held lot across year rollover | No silent healing; next-season history and cash effect remain. |
| N7 | Replant or re-cool then resell | Bounded paid recovery changes outcome once without restoring full free value. |
| P1 | Plant in the optimum window with an active pollination contract | Better fruit set/grade and timely frost avoidance for a real input cost. |
| P2 | Hand-pick on time and cool-hold correctly | Higher grade and price with real labour/holding cost and no minting. |
| P3 | Sort and divert a rejected lot lawfully | Disposal posts once, leaves no saleable lot and preserves liability truth. |

Every finding must add its own positive and negative pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `pumpkin` and its direct coupling paths; do not turn this into a general pollination, weather, labour or finance audit.
- Do not invent chilling thresholds, holding clocks, buyer gates or cleanup actions; dynamic field/lot ids come from state.
- Distinguish catalog identity `pumpkin` from a dynamic stand, lot and work-order instance.
- Do not count a helper, profile string or notice as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/pumpkin/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
