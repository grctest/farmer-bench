# Consequence audit — barley

Audit what happens after spring barley is planted outside its window, is left unharvested through shatter and lodging, is harvested wet or overheated, is stored in a hot bin, or loses the malting premium to protein drift and Fusarium/DON. Start from current source and catalog truth, not historical audit text or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read the current `barley` catalog entry and implementation before consulting `prompt_results/`; prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, profile string or notice without a live caller is not an implemented consequence. A source-derived calculation can prove a grade/protein impossibility but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use a 730-day horizon for rotation/Fusarium and year-boundary claims and `realism_v1` for zone/weather seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Catalog ids are crop ids. Field ids and lot ids are dynamic and must be taken from persisted state; do not invent them.

| Entity / current id | Required coverage | Failure, spread and recovery focus |
|---|---|---|
| Barley stand `barley` | Plant Mar 20–Apr 25, optimum Mar 25–Apr 10; 1,100 GDD at 4/28 °C; `stubble_crop`, `storage_sensitive`, `straw_yielding` | Late planting into heat, shatter/lodging, protein overshoot, Fusarium/DON, unharvested field memory |
| Preceding cereal stand (dynamic `fieldId`) | `rotationPathogenPressure` carries Fusarium pressure | Disease pressure spread across rotation into malting barley |
| Malting/feed buyers `coop_contract`, `spot_elevator`, `feed_mill` | `malting` vs `feed` grade gate at every outlet | Protein/moisture/germination/DON refusal, downgrade to feed, contract fallback |
| Bin/dryer (dynamic lot id) | `safeStorageMoisture`, drying, aeration, wet holding clock | Hot-bin rot, shrink, mycotoxin/DON, loss of germination and malting premium |

Decide explicitly for every row: immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/barley.json`; `src/farmbench/catalog/crops.ts#findCropDefinition`, `#SPECIALTY_CROP_IDS`, `#STORAGE_SENSITIVE_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#contaminationDowngrade`.
- Timing and stand: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#FLOWERING_HEAT_RULES`, `#floweringHeatYieldFactor`, `#MULCH_BONUS_CROPS`, `#CONTRACT_GATED_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/phenology.ts#createCropStand`, `#stageForStandGdd`, `#advanceStandDayWithClimate`.
- Protein, disease and grade: `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`, `#applyCropNutrientUptake`; `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`, `#donAdjustedMycotoxinRisk`, `#germinationDecayPctPer30Days`, `#publishedTestWeightBandForCrop`, `#rotationPathogenPressure`, `#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`, `#harvestQualityOverlay`; `src/farmbench/engine/pests.ts#diseaseInfectionPressure`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`.
- Harvest, storage and sale: `src/farmbench/engine/harvest.ts#harvestToInventory`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#estimateDrying`, `#grainNightShrinkLoss`, `#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `#binSpoilageLossBu`, `#binMixingSpoilageShare`, `#siloHeatingRisk`; `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`.
- Dispatch and settlement: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record the `barley` field id, stand stage/GDD, nitrogen applied, preceding cereal, malting contract, harvest/drying work orders, bins and opening NAV.
2. **Trigger** — name the reachable omission, late planting, nitrogen overshoot, skipped fungicide, shatter/lodging, wet harvest, hot bin or buyer rejection and the public action that can reach it.
3. **Immediate effect** — identify the first persisted stand, protein, disease-pressure, moisture, inventory, work-order or liability mutation.
4. **Delayed degradation** — derive heat/pod loss, protein drift outside 9–12.5%, germination drop, shrink, DON/sample risk and grade dock with bounds and integer bushels.
5. **Spread** — trace Fusarium from a preceding cereal, wet lots to shared bins via `binMixingSpoilageShare`, and rejected malting lots to feed buyers and cash through real callers.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary: failed stand, rotation pressure, stubble/straw residue, hot-bin state, malting-grade loss and receivables.
7. **Observation** — identify the first status/alert that discloses heading date, projected protein, Fusarium risk, harvest moisture and bin heat before irreversible premium loss.
8. **Recovery** — identify the paid action: re-dry, aerate, recondition, re-grade to feed, replant or contract fallback; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace protein/moisture/germination/DON grade through `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket`; a `feed` or DON lot must never be paid at the malting price.
10. **Settlement** — reconcile inventory, shrink, drying, freight, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling as malting, lot split, another buyer, donation, feed diversion, insurance or forced sale; every outlet must consume the same persisted grade/safety truth.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for barley |
|---|---|
| 1. Triggerable and reachable | Public planting, fertiliser, harvest, drying and sale paths can reach every omission and failure; the malting flag alone does not count. |
| 2. Immediate and stateful | First material effect changes persisted stand, protein, disease-pressure, moisture, grade, work-order, inventory or liability state. |
| 3. Progressive and bounded | Protein drift, shatter, shrink, bin spoilage and DON risk worsen under explicit clamps and integer bushels. |
| 4. Propagating | Fusarium, wet lots and downgraded grades reach rotation successors, shared bins, malting/feed buyers and cash through actual callers. |
| 5. Persistent | Failed stand, rotation pressure, straw/stubble state, hot-bin state and receivables survive their documented boundaries. |
| 6. Observable and actionable | Heading, protein, disease, harvest-moisture and bin-heat alerts disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Re-drying, aeration, reconditioning, regrading and diversion are reachable, bounded and charged once without free premium restoration. |
| 8. Valued and refused correctly | Every malting/feed outlet consumes the same protein, moisture, germination and DON truth; no caller label upgrades a feed lot. |
| 9. Settled and durable | Seed, N, fuel, drying, freight, sale, receivable, liability and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Protein/malting, Fusarium-DON and storage consequences

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Wrong planting window | Plant before Mar 20 or after Apr 25; verify crusting, stand kill and heading pushed into July heat. |
| Skipped harvest | Leave mature standing grain past Aug 10; verify shatter/lodging and that the field remains consequential next year. |
| Protein overshoot | Apply excess N via `barleyProteinPctFromNitrogen`; verify protein above 12.5% forces `feed` grade everywhere. |
| Wet harvest and hot bin | Harvest above the 15% severe gate and hold warm; verify shrink, `siloHeatingRisk`, germination drop and DON risk. |
| Fusarium/DON | Follow a cereal, skip the heading fungicide window; verify `rotationPathogenPressure`/`diseaseInfectionPressure` rejects malting. |
| Straw/stubble legacy | Exercise the `stubble_crop`/`straw_yielding` and `MULCH_BONUS_CROPS` path; verify residue persists into soil state. |

### Delayed degradation and spread

Prove or refute: late planting pushes heading/grain fill into heat that raises protein past spec; skipped harvest leaves a consequential stand with a horizon marker into the next year; excess N converts to protein that voids the malting premium; a wet lot shrinks and heats through Night while `binMixingSpoilageShare` damages neighbours; Fusarium/DON pressure carries across rotation via `donAdjustedMycotoxinRisk` and `germinationDecayPctPer30Days` degrades germination. Note the documented discrepancy between the 9–12.5% source spec and any plan-stated 11.5–13.5% band; reconcile rather than average.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of failed stand, rotation pressure, stubble/straw residue, mulch bonus, hot-bin state, malting-grade loss and receivables. A new crop year must inherit the persisted barley legacy.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable alert for planting deadline, soil temperature, heading date, projected protein, Fusarium risk, harvest moisture and bin heat; verify `enablingTool` names resolve.
- Compare re-drying, aeration, reconditioning, regrading to feed, contract fallback and replant. Reconcile N, fuel, labour, shrink, freight, cash and residual damage.
- Trace `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` across `coop_contract`, `spot_elevator` and `feed_mill`; a feed/wet/DON lot must earn less everywhere.
- Attempt to erase damage by caller price, relabeling as malting, lot split, year rollover, donation, feed diversion, insurance or a second sale. None may mint value, double-charge or leave stale references.
- Verify duplicate scheduler completion, reflection retry and replay cannot double-post moisture, shrink, spoilage, grade, cash and NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant outside the window, then push heading into heat | Stand/protein consequences progress and stay observable; no silent reset. |
| N2 | Simply omit harvest of mature grain | Shatter/lodging and field state persist into the next year; no free disappearance. |
| N3 | Overshoot N so protein exceeds 12.5% | Malting premium is lost at every outlet through `maltingBarleyQuality`. |
| N4 | Harvest above the severe gate and hold in a hot bin | Shrink, heating, `germinationDecayPctPer30Days` germination loss and `donAdjustedMycotoxinRisk` sample grade reach settled truth. |
| N5 | Follow a cereal and skip the heading fungicide window | Fusarium/DON pressure propagates and malting is refused everywhere. |
| N6 | Carry rotation pressure and a downgraded lot across year rollover | No silent healing; next-season cost and field consequence remain. |
| N7 | Re-dry/regrade to feed then resell | Bounded paid recovery changes outcome once without restoring free premium. |
| P1 | Plant on time with split N and a clean rotation | Protein inside spec with a real N cost and no DON rejection. |
| P2 | Harvest at target moisture and dry/aerate correctly | Malting grade and price preserved with real fuel and shrink cost. |
| P3 | Route a DON lot to a lawful feed outlet | Disposal posts once, leaves no malting lot and preserves liability truth. |

Every finding must add its own positive and negative pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `barley` and its direct coupling paths; do not turn this into a general malting, drying, rotation or finance audit.
- Do not invent protein bands, germination/DON gates, cleaning actions or buyer gates; dynamic field/lot ids come from state.
- Distinguish catalog identity `barley` from a dynamic stand, lot and work-order instance.
- Do not count a helper, flag or notice as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/barley/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
