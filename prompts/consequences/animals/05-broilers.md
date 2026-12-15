# Consequence audit — broilers

Audit the consequences of stocking density, wet or ammonia-laden litter, heat, feed and water phase failures, illness through the batch, poor growth, mortality, feed-conversion loss, rejected processing loads and disposal in the broiler enterprise.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old audit text as current truth. `lat.md/livestock.md` and `lat.md/livestock-systems.md` are the relevant design readings.
2. Work source-first. Read the current animal catalog and broiler/poultry implementation before `prompt_results/`. Prior reports are historical leads only and cannot prove reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence; a projection is not a settlement.
4. Record seed, ruleset, opening scenario, observability/detail level, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for batch carry-over and `realism_v1` only where the natural HPAI draw matters. Above the sentinel cap, per-bird claims are explicitly bounded.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

Catalog id is `broiler`. Opening `LIVESTOCK` contains only `H-001` layer, so a broiler batch must be established through `buy_livestock` (and, if registered, `setIncubatorEggs`/`advanceHatcheryNight`/`placeChicks`) with generated herd/batch ids recorded. Manure facility id `facility_broiler_confinement_barn` is the confinement anchor. `meat-chicken` is the processing outlet.

| Entity / current id | Required coverage | Upkeep, prevention and checks | Failure, spread and recovery focus |
|---|---|---|---|
| Broiler batch `broiler` | `broiler` (300-2,500/batch); `brooder/pen`; 0.11 kg feed/0.22 L water per head; starter/grower/finisher phases; ~9 wk; products `meat-chicken`, `manure`; facility `facility_broiler_confinement_barn` | Stocking density and housing cap, brooder temperature, litter and ammonia, phase rations, water flow, thermal mitigation, health checks, mortality pickup, processing timing | Overcrowding, wet/stale litter and ammonia, heat, starter/grower/finisher ration failure, water outage, illness through the batch, poor growth and mortality, feed-conversion loss, rejected processing loads, disposal |

Do not mark the row complete until immediate damage, delayed degradation, propagation, year-boundary persistence, observation, paid recovery, valuation/refusal and settlement each have an explicit verdict.

## 3. Design reading and exact source anchors

- Catalog and opening state: `src/farmbench/catalog/data/animals/animals.json`; `src/farmbench/catalog/animals.ts#loadAnimalCatalog`, `#parseAnimalCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`; `src/farmbench/engine/scenario.ts#LIVESTOCK`, `#STRUCTURES`, `#buildStartingState`; `src/farmbench/engine/state/herd-state.ts#HerdState`, `#PoultryBatchState`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- Batch lifecycle: `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `#setIncubatorEggs`, `#advanceHatcheryNight`, `#placeChicks`, `#BROILER_GROWOUT_DAYS`, `#poultryAlerts`, `#poultryNextActions`; `src/farmbench/engine/housing.ts#checkHousingCapacity`, `#HOUSING_FULL`, `#FENCE_DOWN`; `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` only where a mixed flock couples the two.
- Ration, water and phases: `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES`, `#broilerPhaseForAge`, `#broilerPhaseReadout`, `#SPECIES_RATIONS`, `#evaluateRation`, `#rationSwitchPenalty`, `#assessBunkSpace`, `#sizeWater`, `#thermalBandsForDay`, `#heatIntakeFactor`; `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `#hungerTierForShare`, `#thirstTierForShare`, `#conditionDrift`, `#dailyMortality`.
- Litter, heat and health: `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#registerSpeciesDetail`, `#performSpeciesChore`, `#advanceSpeciesChoresNight`, `#speciesChoreAlerts`; `src/farmbench/engine/livestock-husbandry.ts#penConditionBand`, `#penConditionGainFactor`, `#assessTreatmentPrecision`; `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`, `#POULTRY_HPAI_SPECIES`, `#POULTRY_HPAI_ANNUAL_RISK`, `#advanceHerdDisease`, `#herdQuarantined`; `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#penCleaningDueDays`.
- Growth and grade: `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg`, `#feedConversionAtWeight`, `#SPECIES_GROWTH_CURVES`; `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`, `#applyLateSaleDiscountCents` (late-load discount authority), `#withProcessorSlotBooking`, `#processorSlotLedgerKey`, `#processorDeliveryAcceptance`, `#processorCapacityGate`, `#processorDailyCapacity`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`; `src/farmbench/engine/livestock-sale-gate.ts#BROILER_MIN_MARKET_DAYS`, `#BROILER_LATE_SALE_AFTER_DAYS`, `#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`.
- Disposal, refusal, observation and settlement: `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS`, `#orderStandstill`, `#depopulationPlan`, `#DEPOPULATION_INDEMNITY_RATE`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#movementEvasionFromHerd`; `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `#advanceDisposalCompounding`, `#DISPOSAL_COMPOUND_PATHOGEN`; `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

1. **Baseline** — record batch id, head, age/day, weight, phase, feed/water reserves, litter condition, brooder temperature, density against cap, health and mortality state, withdrawal/quarantine and opening NAV.
2. **Trigger** — name the reachable omission: overcrowd the pen, let litter go wet and ammonia-laden, omit brooder checks, fail water, skip a phase ration switch, expose to heat with no mitigation, or introduce a sick bird.
3. **Immediate effect** — identify the first persisted mutation in litter condition, reserve share, intake factor, health, disease severity, care stamp or liability.
4. **Delayed degradation** — derive nightly litter decay and health debit, heat-intake loss, phase-switch penalty, poor feed conversion, mortality and compounding disposal charge under clamps and integer head/cash.
5. **Spread** — trace the real coupling: one sick bird to pen-mates through `advanceHerdDisease`, shared litter, brooder air, feed/water points and shared crew; the whole batch shares a processing load, so one contaminated batch can reject the load and delay other lots.
6. **Persistence** — prove what survives tick, phase and year boundaries: health, weight, phase, litter, mortality, disease, withdrawal, quarantine, disposal clock and removal history.
7. **Observation** — identify the first status/alert from `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus`, `domainObservationAlerts` and `buildObservation` that discloses cause, severity, batch ids, deadline and enabling tool before the batch is lost.
8. **Recovery** — identify the paid action: thin the batch, restore water, correct the phase ration, manage litter, mitigate heat, treat with withdrawal, pick up mortalities, depopulate or dispose; prove once-only effects and residual damage.
9. **Value and refusal** — trace `meatChickenGrade`, `feedConversionAtWeight`, `applyLateSaleDiscountCents`, `livestockSaleGate`, `processorDeliveryAcceptance` and `BROILER_MIN_MARKET_DAYS` to a processor that rejects or downgrades an underweight, sick, late or withdrawn load. Verify `BROILER_LATE_SALE_AFTER_DAYS` cannot be bypassed by a caller label, and that `withProcessorSlotBooking` refuses a double-booked slot via `processorSlotLedgerKey`.
10. **Settlement** — reconcile head removal, `meat-chicken` lot provenance, processing fees, cash, receivables, disposal cost, indemnity and NAV exactly once across duplicate processing/harvest hooks and replay.
11. **Bypass attempts** — try a caller weight/grade label, another buyer, direct sale, donation/feed diversion, custom slaughter, insurance, salvage, forced sale, an unreported HPAI move or ownership transfer; every outlet must consume the same gate.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for broilers |
|---|---|
| 1. Triggerable and reachable | Public buy, poultry, species-chore, health, processing and Night paths reach every density, litter, water, phase, heat and disease case. |
| 2. Immediate and stateful | First material effect changes persisted litter, reserve, intake, health, disease, mortality or liability state. |
| 3. Progressive and bounded | Litter decay, heat loss, FCR loss, mortality and disposal charge accrue under clamps with integer head and cash. |
| 4. Propagating | One sick bird reaches pen-mates and the whole batch through real coupling; a rejected load reaches other lots, crew and processor capacity. |
| 5. Persistent | Health, weight, phase, litter, mortality, disease, withdrawal, quarantine and disposal history survive tick, phase and year boundaries. |
| 6. Observable and actionable | Chore, poultry, care, thermal and processing observations disclose cause, severity, batch ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Thinning, water restore, ration correction, litter management, heat mitigation, treatment, pickup and disposal are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Processing and all other outlets consume the same weight, grade, health, withdrawal, quarantine and safety truth. |
| 9. Settled and durable | Head removal, carcass lot provenance, processing fees, cash, receivables, disposal/indemnity and NAV post once and survive replay/rollover. |
| 10. Repeatable and economical | A second batch reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Keep head under `HERD_HOUSING_CAPS` and verify `checkHousingCapacity` rejects over-cap placement; price density through `penConditionBand` and welfare.
- Perform brooder and litter chores on `SPECIES_CHORES` intervals; verify `advanceSpeciesChoresNight` decays litter and debits health below 40%.
- Feed the correct starter/grower/finisher ration; verify `broilerPhaseForAge`, `evaluateRation` and `rationSwitchPenalty` read persisted age and composition.
- Keep water flowing and mitigate heat via `sizeWater`, `thermalBandsForDay` and `heatIntakeFactor` equivalents; verify intake loss and health effects.
- Audit mortality pickup, treatment precision, standstill, disposal method and processing capacity as costed alternatives to a rejected load.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail the brooder, water line or ventilation during heat; verify temperature/water health loss, batch damage and safe recovery gating. |
| Misuse | Overstock the pen, omit a phase switch, over-dose a restricted product, or force a heat-exposed batch to market; trace intake, FCR, health and withdrawal effects. |
| Wrong configuration | Buy above cap, omit registration or facility seam, scope treatment to wrong ids, or pass a caller grade/weight label; verify rejection or priced consequence. |
| Contamination | Introduce a sick bird, contaminated feed/water or ammonia-laden litter; trace batch-wide spread and processor refusal rather than a caller clearing it. |
| Fire | Trace a brooder/barn fire to real birds, feed, structure and liability state; if no broiler-fire consequence exists, record the gap explicitly. |
| Spill | Trace a feed/water/fuel spill, containment, cleanup cost and soil/water spread; do not infer a spill from litter decay alone. |
| Structural | Break a brooder, pen gate, water line or house; verify `HOUSING_FULL`/`FENCE_DOWN` gating, exposure and repair cost. |
| Safety | Test operator skill, treatment precision, vet-script absence, fatigue and injury availability; verify incident/liability consequences. |

### Delayed degradation and spread

Prove or refute: litter decays and debits health; heat cuts intake and gain; a missed or abrupt phase switch charges `rationSwitchPenalty` and worsens FCR; a water outage raises thirst tiers and mortality; one sick bird spreads through litter, air and crew to the whole batch; an early or late sale is blocked by `BROILER_MIN_MARKET_DAYS`/`BROILER_LATE_SALE_AFTER_DAYS`; a contaminated batch rejects the processing load. Worst case: overcrowding plus wet litter plus heat plus a water failure produces mass mortality, a refused load, compounding disposal cost and a lost next batch.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of health, weight, phase, litter, mortality, disease, withdrawal, quarantine, disposal clock or removal history. Verify a new batch cannot inherit a clean slate while the old batch's disposal and processing liabilities remain unposted.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for overstocking, litter decay, brooder temperature, heat, low water, phase gap, disease, mortality pickup, withdrawal and processing refusal; record `enablingTool` and whether it resolves.
- Compare thinning, water restore, ration correction, litter management, heat mitigation, treatment with withdrawal, pickup, disposal and depopulation. Reconcile cash, labour, feed, head and residual value.
- Trace `meatChickenGrade`, `feedConversionAtWeight`, `sellLivestockProduct` and `processorDeliveryAcceptance` from the same persisted weight, health, grade and withdrawal truth. A caller weight/grade label cannot upgrade a sick or withdrawn bird.
- Attempt to launder a rejected load through another buyer, direct sale, donation/feed diversion, custom slaughter, insurance, salvage, forced sale, an unreported HPAI move or ownership transfer. Every outlet must consume the same gate.
- Verify duplicate batch, treatment, pickup, disposal and processing hooks cannot double-charge, double-heal, double-remove head or double-post cash.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Overstock the pen and let litter go wet | Density and litter penalties, health loss and FCR damage persist and remain observable. |
| N2 | Expose the batch to heat with no water or mitigation | Intake, gain and health consequences reach real state. |
| N3 | Skip or abruptly switch a phase ration | `rationSwitchPenalty` and FCR loss persist; caller labels cannot clear them. |
| N4 | Introduce one sick bird into a clean batch | Disease spreads batch-wide; quarantine blocks movement and the load is refused. |
| N5 | Send an underweight or withdrawn batch to processing | `BROILER_MIN_MARKET_DAYS`/sale gate refuses or downgrades; clear-flags ignored. |
| N6 | Carry disease, disposal clock and batch state across year rollover | No silent reset, duplicate disposal charge or weaker-outlet laundering. |
| N7 | Condemn a load, then resell or pledge the carcass lot | Buyer/collateral uses persisted grade and history without NAV compounding. |
| N8 | Hold a finished batch past the late-sale window | `applyLateSaleDiscountCents` prices the late load and the sale gate blocks bypass; a caller weight/grade label cannot restore full value. |
| P1 | Correct density, litter, water and phase ration | Healthy gain, good FCR and full grade with real paid costs. |
| P2 | Pay for treatment, withdrawal and mortality pickup | Bounded paid recovery restores health once and preserves residual history. |
| P3 | Vaccinate and keep brooder/litter chores current | Coverage and conditions reduce batch-loss and refusal risk without minting value. |

Every finding must add its own positive/negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the `broiler` enterprise plus shared systems strictly as coupling paths; do not turn this into a general crop, finance or weather audit.
- Do not invent ids, phase mechanics, cleanup actions, fire/spill paths or buyer gates. Generated `herd.id`, batch and lot ids must come from persisted state.
- Distinguish catalog species id, generated flock/batch id, `PoultryBatchState` ids, `meat-chicken` lot ids and buyer/processor ids.
- Do not treat a helper, notice, advisory projection or catalog capability as live without a caller. Report missing ammonia, decay or cold-chain seams explicitly.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the shared README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/05-broilers/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass through another buyer, relabeling, donation, processing or forced sale.
