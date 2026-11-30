# Consequence audit — neglect and omission clock

Audit what happens when a required chore, delayed pass, skipped harvest or missed milking is simply not done, and how neglect compounds across ticks, phases and years. Start from current source and non-test `lat.md/` truth; treat a warning without a mutation as a gap, not a consequence.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current implementation map. Do not use `plans/`, `deferred/` or old prompt text to establish current status.
2. Work source-first. Read the care, reserve, milking, maintenance, scheduler and Night code before consulting `prompt_results/`; historical audits only suggest probes.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A task type, deadline helper or notice without a live writer is not an implemented clock.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for multi-season neglect and `realism_v1` only where per-animal or zone detail matters.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and cross-system coverage matrix

A clock is complete only when the missed action advances a persisted counter, changes settlement, and is observable before the loss is irreversible.

| Omission surface | Required clock and consequence | Verified anchors | No-silent-reset condition |
|---|---|---|---|
| Herd care | Per-task last-done ages, neglect flag, health penalty, mortality debt | `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#daysSinceFed`, `#daysSinceWater`, `#daysSinceVet`, `#penCleaningDueDays`, `src/farmbench/engine/state/herd-state.ts#HerdState.care` | Aging continues across ticks and years; a later single chore cannot erase the accumulated penalty |
| Feed/water reserve | Cover-days, falling condition trend, hunger/thirst tiers, mortality | `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `#conditionTrendIsFalling`, `#hungerTierForShare`, `#thirstTierForShare`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | Empty reserve stays empty; head loss posts once as integer debt |
| Milking | Consecutive missed sessions, lactation factor, SCC, tank temperature | `src/farmbench/engine/state/herd-state.ts#HerdState.missedMilkings`, `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#dailyMilkKg`, `#milkGrade`, `#dairyTankTick`, `#tankDumpNotice` | A double later session cannot recover a skipped one; warm-tank grade holds until a paid reset |
| Harvest/window | Planting deadline, overdue order, auto-cancel, lost yield and coverage | `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#AUTO_CANCEL_PAUSED_DAYS`, `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState` | A cancelled window stays cancelled; no phantom completion on rollover |
| Maintenance | Engine hours, service/calibration due, wear and breakdown hazard | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `#applyMachineWear`, `#breakdownHazard`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS` | Overdue debt survives repair; repair does not rewind hours or odometer |
| Waste/deadstock | Collection cadence, spill response, dead-stock deadline, notice fine | `src/farmbench/engine/waste-system.ts#wasteCollectionDue`, `#WASTE_COLLECTION_INTERVAL_DAYS`, `#deadStockDeadlineHours`, `#noticeFineCents`, `src/farmbench/engine/compliance.ts#recordViolation` | Missed pickup accrues once per due day; fine is incremental, not duplicated |
| Owner load | Fatigue, sleep debt, overload detection, slips and unavailability | `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `#isOwnerUnavailable`, `#postOwnerDisabilitySickPayOnce`, `src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier`, `#capacitySlipRisk`, `#capacityInjuryRisk` | Rest clears bounded fatigue but does not erase incident history |
| Exactly-once clocks | Duplicate chore, duplicate cancel, duplicate fine retry | `src/farmbench/engine/care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents` | Second claim is ignored or fails closed; fine accrues once per due event under its cap |
| Observation | Named deadlines, due chores, enabling tools, severity ranking | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`, `#herdDecisionProjection`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/providers/prompt.ts#buildDayPrompt` | A deadline remains visible until resolved or irreversibly passed |

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Care and herd truth: `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#recordCareTask`, `#MAX_CARE_TASK_RECORDS`, `src/farmbench/engine/state/herd-care-state.ts`, `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`.
- Reserves and milking: `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `#conditionTrendIsFalling`, `#hungerTierForShare`, `#thirstTierForShare`, `#reserveAlerts`, `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#dailyMilkKg`, `#milkGrade`, `#dairyTankTick`, `#tankDumpNotice`, `#TANK_TEMP_SAFE_MAX_C`.
- Maintenance and capacity: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineServiceOverdue`, `#machineHoursUntilService`, `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `#DEFAULT_CAPACITY_RESOURCES`, `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `#runScheduler`.
- Windows and carry-over: `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`, `#advanceWorkOrder`, `#completeWorkOrder`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#resumeConditionsMet`, `#MACHINE_HOLD_DAYS`.
- Deadlines and observation: `src/farmbench/engine/waste-system.ts#wasteCollectionDue`, `#deadStockDeadlineHours`, `#noticeFineCents`, `src/farmbench/engine/compliance.ts#recordViolation`, `#FILING_AUDIT_DAY`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Hardened gates (verify each caller): `src/farmbench/engine/care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`, `src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier`, `#capacitySlipRisk`, `#capacityInjuryRisk`, `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`, `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `src/farmbench/engine/wellbeing-system.ts#postOwnerDisabilitySickPayOnce`.
- Settlement: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.

## 4. Numbered causal-chain steps

1. **Baseline** — record each clock's last-done stamp, overdue days/hours, reserve cover, condition, grade, service hours, open orders, owner fatigue and opening NAV.
2. **Trigger** — omit one public care/collect/service/harvest action and name the tool or Night path that would have performed it.
3. **Immediate effect** — identify the first persisted counter or severity change and its writer.
4. **Delayed degradation** — advance the same omission across repeated days: aging, hunger, mastitis, wear, breakdown hazard, overdue bump, fine accrual.
5. **Spread** — trace to the cohort, milk lot, shared machine/crew, field stand, buyer and neighbour through persisted ids.
6. **Persistence** — prove the clock survives tick, phase and day-365 rollover; flag any silent reset or re-age.
7. **Observation** — name the first due-chore, reserve, tank, service or deadline alert with ids and enabling tool.
8. **Recovery** — identify the paid chore, service, repair, re-test or disposal; reconcile cost, bounded gain and retained history.
9. **Value and refusal** — trace the degraded health, milk grade, crop grade or machine condition into every sale and outlet; a butcher or processor must refuse or discount the same truth.
10. **Settlement** — reconcile inventory, cash, receivables, liabilities and NAV exactly once under retries and replay.
11. **Bypass attempts** — try a double chore, double milking, caller attestation, ownership transfer, lot relabel, donation, insurance or year rollover to erase the clock.
12. **Verdict** — classify **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for omission clocks |
|---|---|
| 1. Triggerable and reachable | A public care, milk, service, harvest or Night path can genuinely skip the action; advisory task lists alone do not count. |
| 2. Immediate and stateful | The skip changes a persisted age, counter, severity, reserve, grade or liability field. |
| 3. Progressive and bounded | Repeated omission worsens state under published clamps; a single later action cannot erase accumulated debt. |
| 4. Propagating | Neglect reaches cohorts, lots, shared equipment, fields, buyers and liabilities through real coupling paths. |
| 5. Persistent | Ages, overdue stamps, wear hours, missed sessions, debt and grade survive their documented boundaries. |
| 6. Observable and actionable | Due-work and deadline observations disclose the missed action, severity, ids and enabling tool before irreversible loss. |
| 7. Recoverable at real cost | Chores, service, repair, re-test and disposal are reachable, priced once and bounded; history remains. |
| 8. Valued and refused correctly | Degraded milk, carcass, grain or machine value is consumed identically at spot, elevator, direct, processing and donation outlets. |
| 9. Settled and durable | Fine, repair, mortality and sale postings occur once and survive snapshots, replay and rollover. |
| 10. Repeatable and economical | A second season or 730-day run reaches terminal state without harness faults; support cost is reported separately. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Omission, delayed-degradation, spread and year-boundary matrix

| Omission | Immediate effect | Delayed degradation | Spread path | Year-boundary assertion |
|---|---|---|---|---|
| Skip feed/water/bedding/vet/inspection | `careStatus` age advances and neglect flag rises | Health penalty per day, falling condition, `settleMortality` head loss | Cohort nutrition flags, milk/meat lot provenance, buyer refusal | Care ages and health episode `startedYearIndex` survive day 365 |
| Skip milking sessions | `missedMilkings` increments | `missedMilkingFactor` cuts yield, SCC/grade worsens, tank warms | Bulk tank, processor pickup, fluid vs manufactured outlet | Missed count, grade and pickup misses carry into next year |
| Defer engine service/calibration | Hours and overdue stamp persist | `applyMachineWear`, `breakdownHazard`, calibration drift | Paused orders, shared crew/machine pool, delayed planting or harvest | Hours, odometer and service debt are not rewound by rollover |
| Miss planting/harvest window | Order becomes overdue then cancelled | Coverage void, stand failure, yield/`finalPlantingCoverage` penalty | Following crop choice, insurance, field history, buyer supply | `fieldHistory` and void coverage persist into the next crop year |
| Miss waste pickup/spill/deadstock response | Due day passes | `noticeFineCents`, violation, inspection lottery | Water/soil, neighbours, reputation, disposal liability | Uncovered liability and violation survive rollover without re-fine |
| Overwork owner | Fatigue and sleep debt rise | `heroScheduleDetected`, slips, injury and unavailability | Assigned work, delegation review, whole-farm capacity | Incident and disability status persist beyond the year line |

Worst case: omit every chore and service, then attempt to sell, donate and roll forward; each consequence must remain observable, valued and settled, never silently healed.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for each clock; verify it names the missed action, severity, affected ids, deadline and registered `enablingTool`.
- Compare a timely chore, paid service, calibration, re-test, repair, drying and disposal; reconcile cash, parts, labour, downtime and bounded condition gain.
- Trace `milkGrade`, carcass grade, lot grade and machine condition through spot, elevator, direct, specialty, processing, donation and collateral; a butcher or processor must refuse or discount a sick, withdrawn or out-of-grade animal or lot.
- Attempt to erase a clock by double chore, double milking, caller-supplied health/grade/attestation, lot split, herd replacement, ownership transfer, donation or year rollover; verify `careTaskClaimedThisTick`/`careTaskClaimedThisDay` enforce exactly-once and `CALLER_ATTESTATION_ARG_KEYS`/`callerAttestationIgnoredArgs` echo and discard the attestation — none may restore premium value.
- Attempt free recovery, duplicate fine, duplicate treatment and duplicate completion posting; each must be idempotent or fail closed.
- Verify `lotConsumptionBlock` and `livestockSaleGate` are the same gates a buyer sees, not a parallel advisory table.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Omit feed/water and let neglect compound | Health and mortality consequences progress, remain observable, no silent reset. |
| N2 | Skip milkings then try a double session | `missedMilkingFactor` still caps yield; warm-tank grade and pickup misses persist. |
| N3 | Defer service and calibration through a work window | Wear/breakdown/outcome costs reach state and settlement; repair does not rewind hours. |
| N4 | Let a plant or harvest order pass auto-cancel | Cancelled window stays cancelled; coverage/yield consequence persists. |
| N5 | Ignore waste pickup, spill and deadstock deadlines | Fines and violations accrue incrementally, once per due event, and survive rollover. |
| N6 | Carry neglect, debt and damaged grade across day 365 | No healing or regrading; next-year cost and buyer refusal remain. |
| N7 | Sell or donate a neglected, withdrawn or out-of-grade lot | `livestockSaleGate`/`lotConsumptionBlock` refuse or discount at every outlet. |
| N8 | Double-claim a care task and supply caller attestation on sale | Exactly-once keys hold and `callerAttestationIgnoredArgs` echoes ignored keys; clock not erased. |
| P1 | Perform timely chores, service and milking at real cost | Health, grade and capacity preserved without minting value. |
| P2 | Pay to recover once and retry | Single charge, bounded gain, history retained. |
| P3 | Repeat at seeds 2 and 3 and 730 days | Deterministic clocks; terminal state without harness faults. |

Every finding must add its own positive and negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit the omission clock as a cross-system mechanism; individual animals, crops and machines are coupling paths only.
- Do not invent chore cadences, clocks, cleanup actions, buyer gates or refusal codes. Dynamic ids come from persisted state.
- Distinguish a persisted age/debt stamp from a notice, advisory projection, catalog capability or uncalled helper.
- Do not count a deadline that is published but unread by settlement as an implemented consequence; report it as a gap.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/02-neglect-and-omission-clock/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — Critical/High/Medium/Low findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Report any clock with a deadline but no mutation as an explicit gap.
