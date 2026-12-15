# Consequence audit — feedlot cattle

Audit the consequences of ration failure, overdense pens, water failure, heat or cold exposure, manure buildup, respiratory disease, treatment failure and buyer refusal in the feedlot enterprise. Start with the omission and follow the chain through pen-wide spread, condemned or downgraded carcasses, shared crew/equipment capacity and settlement.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old audit text as current truth. `lat.md/livestock.md` and `lat.md/livestock-systems.md` are the relevant design readings.
2. Work source-first. Read the current animal catalog and livestock implementation before `prompt_results/`. Prior reports are historical leads only and cannot prove reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence; a projection is not a settlement.
4. Record seed, ruleset, opening scenario, observability/detail level, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for carry-over and `realism_v1` only where its extra seams matter. Under `individual` detail, feedlot cattle get a full animal table.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

Catalog id is `feedlot` (audit alias `beef_feedlot`; the catalog and buy tool use `feedlot`). Opening `LIVESTOCK` contains only `H-001` layer, so a feedlot herd must be bought through `buy_livestock` and its generated `herd.id` recorded. Manure facility ids `facility_beef_confinement_barn` and `facility_beef_open_lot` are the confinement/open-lot anchors.

| Entity / current id | Required coverage | Upkeep, prevention and checks | Failure, spread and recovery focus |
|---|---|---|---|
| Feedlot pen `feedlot` | Buy `feedlot` (0-60 head); `pen`; 10 kg feed/40 L water per head; 4-6 mo cycle; products `graded-carcass`, `manure`; CFO facility `facility_beef_confinement_barn`, open lot `facility_beef_open_lot` | Ration mix and phase, bunk space, water flow and thaw, pen condition and density, manure removal, thermal load and shelter, health programme and vaccination, treatment precision and withdrawal | Ration failure, overdense pen, water outage, heat/cold, manure buildup, BRD/respiratory spread pen-wide, treatment failure, withdrawal, condemned/downgraded carcass, shared equipment/crew capacity, buyer refusal at processing |

Do not mark the row complete until immediate damage, delayed degradation, propagation, year-boundary persistence, observation, paid recovery, valuation/refusal and settlement each have an explicit verdict.

## 3. Design reading and exact source anchors

- Catalog and opening state: `src/farmbench/catalog/data/animals/animals.json`; `src/farmbench/catalog/animals.ts#loadAnimalCatalog`, `#parseAnimalCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`; `src/farmbench/engine/scenario.ts#LIVESTOCK`, `#STRUCTURES`, `#buildStartingState`; `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- Ration, water and thermal load: `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#TMR_COMPONENTS`, `#evaluateRation`, `#rationSwitchPenalty`, `#assessBunkSpace`, `#sizeWater`, `#heatIntakeFactor`, `#thermalBandsForDay`, `#mitigateThermalLoad`; `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `#hungerTierForShare`, `#thirstTierForShare`, `#dailyMortality`, `#conditionDrift`; `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight`, `#weightAtAgeKg`.
- Pen condition, manure and housing: `src/farmbench/engine/livestock-husbandry.ts#penConditionBand`, `#penConditionGainFactor`, `#stockWaterOutage`, `#assessTreatmentPrecision`; `src/farmbench/engine/grazing.ts#penManureKgPerDay`, `#penManureZoneSpread`, `#manureHandlingEconomics`; `src/farmbench/engine/housing.ts#checkHousingCapacity`, `#HOUSING_FULL`, `#FENCE_DOWN`; `src/farmbench/engine/care.ts#careStatus`, `#penCleaningDueDays`, `#herdIsNeglected`.
- Disease, treatment and spread: `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`, `#advanceHerdDisease`, `#vaccinateHerd`, `#herdQuarantined`; `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, `#healthCoverageRiskFactor`, `#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`, `#cohortStatus`; `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`, `#saleGateForHerd`; `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS`, `#healthProgrammeCoverage`, `#dueHealthTasks`.
- Welfare, grade and refusal: `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `#welfareBand`, `#welfarePremiumMultiplier`, `#WELFARE_MINIMUM_STANDARD`; `src/farmbench/engine/livestock-processing.ts#beefCarcassGradeForHerd`, `#beefCarcassGrade`, `#processorDeliveryAcceptance`, `#processorCapacityGate`, `#processorDailyCapacity`, `#withProcessorSlotBooking`, `#processorSlotLedgerKey` (slot-ledger refusal on double-booking), `#applyLateSaleDiscountCents`, `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#lotFoodSafetyBlock`, `#livestockResidueTest`, `#LIVESTOCK_SALE_GATE_CODES`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`.
- Queue, observation, settlement: `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue`, `#manageLivestockDepth`; `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock`, `#MANAGE_LIVESTOCK_ACTIONS`; `src/farmbench/engine/observe.ts#buildObservation`, `#HerdObservation`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

1. **Baseline** — record herd id, head, value, average weight/condition, ration components and phase, bunk/trough space, water reserve, pen condition, density against cap, manure load, thermal band, health/programme coverage, withdrawal/quarantine and opening NAV.
2. **Trigger** — name the reachable omission: wrong or incomplete ration, abrupt phase switch, empty/frozen trough, overdense pen, hot or cold spell with no mitigation, skipped manure removal, skipped health task, or an untreated sick animal.
3. **Immediate effect** — identify the first persisted mutation in reserve share, intake factor, pen condition, health, disease severity, care or treatment stamp, and liability.
4. **Delayed degradation** — derive cumulative gain loss, poor feed conversion, condition drift, pen/manure decay, thermal health loss, BRD progression and treatment-withdrawal accrual under clamps and integer head/cash.
5. **Spread** — trace the real coupling: one BRD case to pen-mates through `advanceHerdDisease`/`advanceAnimalsSeir`, shared bunk and water, manure and ammonia, shared crew, ration lot, scale and processing truck; one sick pen must make neighboring cattle sick and can stall the whole load.
6. **Persistence** — prove what survives tick, phase and year boundaries: health, condition, weight, disease severity, quarantine, withdrawal, pen/manure state, test results and removal history.
7. **Observation** — identify the first status/alert from `careStatus`, `reserveAlerts`, `dueHealthTasks`, `healthProgrammeCoverage`, `processorDeliveryAcceptance` and `buildObservation` that discloses cause, severity, pen ids, deadline and enabling tool before irreversible loss.
8. **Recovery** — identify the paid action: correct ration, restore water, thin the pen, remove manure, mitigate heat/cold, treat with withdrawal, quarantine, or dispose of a dead animal; prove once-only effects and residual damage.
9. **Value and refusal** — trace `beefCarcassGradeForHerd`, `cullSettlementCents`, `applyLateSaleDiscountCents`, `gradeMultiplier`, `livestockSaleGate` and `processorDeliveryAcceptance` to a processor that condemns or downgrades the carcass. A sick or withdrawn steer must be refused at processing, not quietly paid at full grade; verify `withProcessorSlotBooking` refuses a double-booked slot via `processorSlotLedgerKey` with a coded refusal, not a silent overwrite.
10. **Settlement** — reconcile head removal, `graded-carcass` lot provenance, commission/yardage, cash, receivables, liability, disposal cost and NAV exactly once across duplicate queue/processing hooks and replay.
11. **Bypass attempts** — try a caller grade/health label, another buyer, auction, donation, feed diversion, custom slaughter, insurance, salvage, forced sale or ownership transfer; every outlet must consume the same withdrawal, quarantine and safety gate.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for feedlot cattle |
|---|---|
| 1. Triggerable and reachable | Public `buy_livestock`, `manage_livestock`, ration/water, care, health-programme, processor-queue and Night paths reach every failure case. |
| 2. Immediate and stateful | First material effect changes persisted intake, reserve, pen condition, health, disease, treatment or liability state. |
| 3. Progressive and bounded | Gain loss, condition drift, pen/manure decay, BRD severity and withdrawal accrue under clamps with integer head and cash. |
| 4. Propagating | One pen's disease, contaminated ration or water outage reaches pen-mates, adjacent pens, shared bunk/water, crew, ration lot, scale and processor queue. |
| 5. Persistent | Health, weight, disease, quarantine, withdrawal, pen condition, test results and removal history survive tick, phase and year boundaries. |
| 6. Observable and actionable | Herd, pen, reserve, health and processor observations disclose cause, severity, pen ids, deadline and enabling tool in time to act. |
| 7. Recoverable at real cost | Ration fix, water restore, thinning, manure removal, thermal mitigation, treatment and disposal are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Live sale, auction, processor delivery, donation and collateral consume the same grade, health, withdrawal, quarantine and safety truth. |
| 9. Settled and durable | Head removal, carcass lot provenance, commission/yardage, cash, receivables, liabilities and NAV post once and survive replay/rollover. |
| 10. Repeatable and economical | A second batch reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Mix and evaluate the ration against phase needs; prove `evaluateRation`, `rationSwitchPenalty` and `feedHazardHealthFactor` read persisted composition, not caller quality labels.
- Keep bunk and trough space adequate via `assessBunkSpace` and `sizeWater`; verify frozen-water share and water-outage health effects.
- Keep head under `HERD_HOUSING_CAPS` and price density through `penConditionBand`, `herdWelfare` and the disease-hazard multiplier.
- Remove manure on a paid schedule through `manureHandlingEconomics`/`penManureZoneSpread`; verify cost, capacity, weather constraints and spreading liability.
- Audit thermal mitigation, health programme coverage, treatment precision, withdrawal and processor queue capacity as alternatives to emergency loss.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail the water system, feed delivery or pen infrastructure; verify outage health loss, order/queue pause and safe recovery gating. |
| Misuse | Overdense the pen, switch phases abruptly, over-dose a restricted product, or force cattle through heat/cold with no mitigation; trace intake, health, resistance and withdrawal effects. |
| Wrong configuration | Buy above cap, omit registration or facility seam, scope treatment to wrong ids, or set a caller grade/health label; verify rejection or priced consequence. |
| Contamination | Introduce moldy/contaminated ration, tainted water or manure-bound pathogen into the pen; trace `feedHazardHealthFactor` and pen-wide spread to every buyer. |
| Fire | Trace a barn/feed fire to real cattle, feed lot, structure and liability state; if no animal-fire consequence exists, record the gap explicitly. |
| Spill | Trace a fuel/feed/manure spill, containment, cleanup cost and soil/water spread via `penManureZoneSpread`; do not infer a spill from manure accrual alone. |
| Structural | Break a pen gate, trough, bunk or water line; verify `HOUSING_FULL`/`FENCE_DOWN` gating, exposure and repair cost. |
| Safety | Test operator skill, treatment precision, restricted products without vet script, fatigue and injury availability; verify incident/liability consequences. |

### Delayed degradation and spread

Prove or refute: an incomplete ration reduces gain and feed conversion; an abrupt phase switch charges `rationSwitchPenalty`; a frozen trough cuts water share and health; an overdense pen lowers condition and welfare and raises the disease hazard; one BRD case spreads through the pen and stalls the processing load; manure buildup raises pathogen pressure and cleanup cost; a missed withdrawal leaves the whole load refused. Worst case: a water failure plus overcrowding produces pen-wide respiratory disease, mortality, a condemned load, a queue backlog and persisted next-batch loss.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of health, weight, condition, disease severity, quarantine, withdrawal, pen condition, manure load, treatment records, lot provenance or removal history. Verify a new batch cannot inherit a clean slate while the old batch's liabilities remain unposted.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for ration gap, low reserve, frozen water, overstocking, pen/manure decay, BRD, heat/cold, overdue health task, withdrawal and processor refusal; record `enablingTool` and whether it resolves.
- Compare ration correction, water haul/thaw, pen thinning, manure removal, cooling/heating, treatment with withdrawal, quarantine and disposal. Reconcile cash, labour, feed, downtime and condition gain.
- Trace live sale, auction and `processorDeliveryAcceptance`/`beefCarcassGradeForHerd` from the same persisted truth. A sick, withdrawn or condemned animal must be refused or downgraded at processing; check `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED` and `lotFoodSafetyBlock`.
- Attempt to erase consequences by caller grade label, lot split/merge, alternate buyer, donation/feed diversion, custom slaughter, insurance, salvage, forced sale or ownership transfer. Every outlet must consume the same gate.
- Verify duplicate queue submissions, treatment records, residue tests, delivery hooks and replay cannot double-charge, double-heal, double-remove head or double-post cash.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Feed an incomplete ration and switch phases abruptly | Intake/gain loss and penalty persist and remain observable; no free reset. |
| N2 | Overdense the pen and let the trough freeze | Density/water penalties, welfare discount and health loss reach real state. |
| N3 | Let one BRD case run untreated | Disease spreads pen-wide, quarantine blocks movement and the load is refused. |
| N4 | Skip manure removal through a hot spell | Pen condition, pathogen pressure and cleanup cost grow and persist. |
| N5 | Treat with a withheld product, then deliver to processing | `processorDeliveryAcceptance`/sale gate refuses; caller clear-flags are ignored. |
| N6 | Carry disease, withdrawal and pen state across year rollover | No silent healing, duplicate charge or weaker-outlet laundering. |
| N7 | Condemn a carcass, then resell or pledge the lot | Buyer/collateral uses persisted grade and history without NAV compounding. |
| N8 | Double-book a processor slot, then deliver a late load | `withProcessorSlotBooking` refuses the second booking via `processorSlotLedgerKey`; `applyLateSaleDiscountCents` prices the late load; no double-posted slot revenue. |
| P1 | Correct ration, water and density before the health event | Healthy gain and full welfare premium with a real paid cost. |
| P2 | Pay for treatment, withdrawal and pen cleanup | Bounded paid recovery restores health once and preserves residual history. |
| P3 | Vaccinate and keep coverage current before a disease draw | Coverage reduces pen-wide hazard and refusal risk without minting value. |

Every finding must add its own positive/negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the `feedlot` enterprise plus shared systems strictly as coupling paths; do not turn this into a general crop, finance or weather audit.
- Do not invent ids, pathogens, cleanup actions, fire/spill paths or buyer gates. Generated `herd.id` values must come from persisted state; keep the `feedlot`/`beef_feedlot` alias distinction explicit.
- Distinguish catalog species id, generated herd id, individual animal ids, `graded-carcass` lot ids, processor and queue ids.
- Do not count a helper, notice, projection or capability as live without a caller; advisory growth projections are not settlement authorities.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the shared README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/02-feedlot-cattle/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass through another buyer, relabeling, donation, processing or forced sale.
