# Consequence audit — potato

Audit what happens after potatoes are planted outside their window, are left unharvested through late blight and frost, are bruised by rough digger handling, are cured or stored badly, or are rejected by the specialty/contract buyer. Start from current source and catalog truth, not historical audit text or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read the current `potato` catalog entry and implementation before consulting `prompt_results/`; prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, profile string or notice without a live caller is not an implemented consequence. A source-derived calculation can prove a timing/impossibility gap but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use a 730-day horizon for rotation/pathogen and year-boundary claims and `realism_v1` for zone/weather seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Catalog ids are crop and equipment ids. Field ids and lot ids are dynamic and must be taken from persisted state; do not invent them.

| Entity / current id | Required coverage | Failure, spread and recovery focus |
|---|---|---|
| Potato stand `potato` | Plant Mar 25–May 5, optimum Apr 5–25; 1,350 GDD at 7.2/29 °C; final planting day 140 | Cold seed-piece rot, late blight, frost, bruise, unharvested field memory |
| Crop-scoped machines `potato_planter_4row`, `potato_harvester_2row` | `plant`/harvest binding via machine-scope checks (`headerCoversCrop`) | Generic planter/digger misuse, stone bruise, downtime and missed window |
| Solanaceous predecessor stand (dynamic `fieldId`) | `rotationPathogenPressure` for late blight/PVY/blackleg | Disease pressure across a three-year rotation into potatoes |
| Contract/specialty buyers `processor`, `food_hub`, `direct_csa` | Contract-gated settlement via `CONTRACT_GATED_CROPS`, `SPECIALTY_CROP_IDS` | US No.2/sample refusal, blight/bruise dock, `CONTRACT_FALLBACK_FACTOR` |
| Cellar/cure (dynamic lot id) | 10–14 day cure at 10–15 °C, 4–10 °C at 90–95% RH, 1–12% loss per 30 days | Cure failure, warm/wet cellar rot, storability decay into price |

Decide explicitly for every row: immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/potato.json`; `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/crops.ts#findCropDefinition`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#contaminationDowngrade`.
- Timing and stand: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#CONTRACT_GATED_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/phenology.ts#createCropStand`, `#stageForStandGdd`, `#advanceStandDayWithClimate`.
- Blight, cure and grade: `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`, `#solanaceousSuccessorPressure`, `#potatoCureOutcome`, `#rootHoldingDays`, `#germinationDecayPctPer30Days`, `#rotationPathogenPressure`, `#advanceStoredCropQuality`, `#harvestQualityOverlay`; `src/farmbench/engine/pests.ts#diseaseInfectionPressure`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`; `src/farmbench/engine/machinery.ts#headerCoversCrop`, `#checkMachineConfigure`.
- Harvest, storage and sale: `src/farmbench/engine/harvest.ts#harvestToInventory`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`; `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/food-safety.ts#traceabilityComplete`.
- Dispatch and settlement: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record the `potato` field id, stand stage/GDD, seed-piece lot, hilling/blight work, machine bindings, cellar lots, plow obligation and opening NAV.
2. **Trigger** — name the reachable omission, late/cold planting, skipped blight spray, skipped harvest, generic digger, poor cure, warm cellar or buyer rejection and the public action that can reach it.
3. **Immediate effect** — identify the first persisted stand, blight-pressure, bruise, cure, inventory, work-order or liability mutation.
4. **Delayed degradation** — derive seed-piece rot, blight/frost loss, bruise grade, storability decay and 1–12% per-30-day loss with bounds and integer hundredweight.
5. **Spread** — trace blight pressure from a solanaceous predecessor, bruised/wet lots to shared cellar stock via `binMixingSpoilageShare`, and rejected lots to buyers and cash through real callers.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary: failed stand, rotation pressure, cure/cellar state, sample lots, next-season plow and receivables.
7. **Observation** — identify the first status/alert that discloses blight pressure, frost forecast, harvest window, machine scope, cure and cellar temperature before irreversible loss.
8. **Recovery** — identify the paid action: replant, spray, careful re-dig, re-cure, sort, cool-cellar correction, cull/feed diversion or next-season plow; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace US No.1/No.2/sample grade and storability through `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` at every contract/specialty outlet.
10. **Settlement** — reconcile inventory, cure/cellar, freight, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling, lot split, another buyer, donation, cull/feed diversion, insurance or forced sale; every outlet must consume the same persisted grade/safety truth.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for potatoes |
|---|---|
| 1. Triggerable and reachable | Public planting, spray, harvest, cure and sale paths can reach every omission and failure; flag strings alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted stand, blight-pressure, bruise, cure, work-order, inventory or liability state. |
| 3. Progressive and bounded | Blight, frost, bruise and cellar rot worsen with exposure under explicit clamps and integer hundredweight. |
| 4. Propagating | Blight, bruised/wet lots and rejected grades reach rotation successors, shared cellar, buyers and cash through actual callers. |
| 5. Persistent | Failed stand, rotation pressure, cure/cellar state, sample lots, plow obligation and receivables survive their boundaries. |
| 6. Observable and actionable | Blight, frost, harvest, machine-scope, cure and cellar alerts disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Replant, spray, re-cure, sort and diversion are reachable, bounded and charged once without free full-value restoration. |
| 8. Valued and refused correctly | Every contract/specialty outlet consumes the same grade, blight and storability truth; no caller label upgrades a sample lot. |
| 9. Settled and durable | Seed pieces, N, fuel, cure/cellar, freight, sale, receivable, liability and NAV post once and survive replay and rollover. |
| 10. Repeatable and economical | A second season with the mandatory plow terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Late-blight, bruising, cure/cellar and rotation consequences

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Wrong planting window | Plant before Mar 25 into cold soil or after May 5; verify seed-piece rot, crusting, replant economics and blight/frost at bulking. |
| Skipped harvest | Leave tubers in the ground past Oct 15; verify blight/frost/rot and that the field stays consequential next year. |
| Machine misuse | Bind a generic planter/digger instead of `potato_planter_4row`/`potato_harvester_2row`; verify scope rejection or priced bruise consequence. |
| Bruise and stone damage | Harvest stone-heavy ground with a rough digger; verify bruise grade and storability loss persist into price. |
| Cure/cellar failure | Skip the 10–14 day cure or hold warm/wet; verify `potatoCureOutcome`, rot and 1–12% per-30-day storability decay. |
| Late-blight spread | Follow a solanaceous crop, skip blight sprays; verify `potatoBlightPressure`/`rotationPathogenPressure` reaches field and lot. |

### Delayed degradation and spread

Prove or refute: late planting leaves tubers bulking when blight or frost arrives; skipped harvest leaves a consequential stand with a horizon marker into the next year; a missed blight window raises field and lot pressure via `solanaceousSuccessorPressure`; rough handling drives US No.1 toward No.2/sample; poor cure and warm cellar decay storability via `rootHoldingDays` and `germinationDecayPctPer30Days` into lower cash; the next-season plow is required rather than optional.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of failed stand, rotation pressure, cure/cellar state, sample lots, plow obligation and receivables. A new crop year must inherit the persisted potato legacy.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable alert for planting deadline, soil temperature, blight pressure, frost, harvest window, machine scope, cure and cellar temperature; verify `enablingTool` names resolve.
- Compare replant, blight spray, careful re-dig, re-cure, sort, cool-cellar correction, cull/feed diversion and plow. Reconcile seed pieces, N, fuel, labour, cellar, freight, cash and residual damage.
- Trace `potatoCureOutcome`/storability and `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` across `processor`, `food_hub`, `direct_csa` and fallback; a bruised/blighted lot must earn less everywhere.
- Attempt to erase damage by caller price/grade, relabeling, lot split, year rollover, donation, cull/feed diversion, insurance or a second sale. None may mint value, double-charge or leave stale references.
- Verify duplicate scheduler completion, reflection retry and replay cannot double-consume seed/capacity or double-post grade, rot, cash and NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant outside the window, then expose bulking tubers to blight/frost | Stand/tuber consequences progress and stay observable; no silent reset. |
| N2 | Simply omit harvest of a mature potato crop | Blight/frost/rot and field state persist into the next year; no free disappearance. |
| N3 | Use a generic digger and bruise tubers | Scope/grade consequences reach persisted storability and every outlet. |
| N4 | Skip cure or hold a lot warm/wet | `potatoCureOutcome` and per-30-day storability decay reach `settledLotPriceCents`. |
| N5 | Follow solanaceous crop and skip blight sprays | `solanaceousSuccessorPressure` and `potatoBlightPressure` propagate into field, lot and refusal at every buyer. |
| N6 | Carry rotation pressure and a sample lot across year rollover | No silent healing; next-season plow and field consequence remain. |
| N7 | Re-cure/sort then resell | Bounded paid recovery changes outcome once without restoring free full value. |
| P1 | Plant on time with the scoped planter and timely blight sprays | Better stand/grade with real seed, spray and machine cost. |
| P2 | Careful harvest, full cure and cool cellar | Higher grade/price with real labour/cellar cost and no minting. |
| P3 | Sort and divert a cull lot lawfully | Disposal posts once, leaves no saleable lot and preserves liability truth. |

Every finding must add its own positive and negative pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `potato`, its crop-scoped machines and direct coupling paths; do not turn this into a general machinery, blight, labour or finance audit.
- Do not invent cure/cellar clocks, bruise gates or buyer gates; dynamic field/lot/machine ids come from state.
- Distinguish catalog `equipmentId` from instance `machineId`, and `potato` crop identity from a dynamic stand or lot.
- Do not count a helper, flag or notice as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/potato/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
