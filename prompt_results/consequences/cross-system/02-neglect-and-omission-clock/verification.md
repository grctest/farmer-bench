# Verification - neglect and omission clock

Run identity: seed 1, ruleset `standard`, opening `src/farmbench/engine/scenario.ts#buildStartingState`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds 2 and 3 and the 730-day horizon were reasoned from source, not executed. Date 2026-12-18; the workspace is not a git repository, so no commit hash exists and evidence is pinned to file paths and symbols.

This audit was suspended by a server crash after the other thirteen deliverables were written; this file was written on resume. The other deliverables were checked present and non-empty (README, gates 1-10, matrix, findings) before this file was overwritten.

## Evidence classes

| Class | What it covers here | Count |
|---|---|---|
| source-verified | Symbols read this session in `src/farmbench/**` | Every gate row and finding except the catalog-drift half of `F-02-12` |
| committed-artifact | `lat.md/**`, root `README.md`, `CHANGELOG.md` claims | Design reading, `rest_until_fit` claim, doc-vs-source contradictions |
| runtime-probed | None | 0 |
| historical | Prior `prompt_results/` reports in this folder | Used only for the prior findings F-02-01..03 |

## Source-derived checks performed

Each entry names the file and the symbol or section read. Line ranges are the sections read, not the whole file unless stated.

- `src/farmbench/engine/care.ts` (whole file): `CARE_TASKS`, `CARE_TASK_SPECS`, `MAX_CARE_TASK_RECORDS`, `careStatus`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay`, `careTaskClaimedThisTick`, `careTaskClaimedThisDay`, `recordCareTask`, `creditCareReserves`, `pairedDisposalClear`, `damSideDystociaRisk`.
- `src/farmbench/engine/livestock-tick.ts` (sections 365-474, 500-659, 1020-1149, 1530-1629, 1770-1944): `adjustedHealthPct`, `herdHasTickReserves`, `careOverdueNotice`, `finalizeHerdTick` care penalty, dairy missed-milking block, `dairyTankTick` binding, `settleMortality` binding, `productUnitsPerHead` binding, death/birth bookkeeping.
- `src/farmbench/engine/livestock-tick-helpers.ts` (250-489, 490-579): `herdSufficiency`, `settleMortality` debt loop, `productUnitsPerHead`.
- `src/farmbench/engine/livestock-reserves.ts` (130-249, 250-479, 440-639, 740-927): `conditionDrift`, `dailyMortality`, `reserveCoverageDays`, `hungerTierForShare`, `thirstTierForShare`, `allocateProportionalShares`, `rollupCohortNutritionFlags`, `conditionTrendIsFalling`, `reserveAlerts`.
- `src/farmbench/engine/dairy-operations.ts` (140-259, 620-739, 740-833, 1000-1079): `dailyMilkKg`, `missedMilkingFactor`, `nextTankTempC`, `tankDumpShare`, `dairyTankTick`, `tankDumpNotice`, `milkGrade`, `milkAndBlock`, `mastitisRiskFromMissedMilking`.
- `src/farmbench/engine/machinery.ts` (225-354, 730-789): `MACHINE_SERVICE_INTERVAL_HOURS`, `machineHoursUntilService`, `machineMaintenanceCostCents`, `applyMachineWear`, `breakdownHazard`, `machineBreakdownProbability`, `machineServiceOverdue`, `machineryNeglectUpliftPct`.
- `src/farmbench/engine/calibration.ts` (30-209, 280-349): `CALIBRATION_KINDS`, worker hours and intervals, `calibrationDue`, `calibrationOverdue`, the per-kind debit helpers.
- `src/farmbench/engine/waste-system.ts` (30-149, 120-299, 250-489, 400-469, 487-816, 1060-1117): duty kinds and costs, `wasteCollectionDue`, `collectionMissed`, `chargeWasteDuty`, `WASTE_NIGHT_LIABILITY_CAP_CENTS`, `wasteNightLiabilityAccrualCents`, `wasteLiabilityStamp`, `wasteLiabilityPostedKey`, `wasteChargeOnceKey`, `deadStockConditionSeverity`, `deadStockDeadlineHours`, `noticeToComplyDeadline`, `noticeFineCents`, `advanceWasteNightTick`, `wasteInspectionOutcome`.
- `src/farmbench/engine/compliance.ts` (300-379, 1040-1098): `sweepComplianceFilings`, `recordViolation`.
- `src/farmbench/engine/wellbeing-system.ts` (40-219, 300-389): `advanceOwnerWellbeing`, `wellbeingScore`, `slipRate`, `workOrderSlipRate`, `heroScheduleDetected`, `ownerStatus`.
- `src/farmbench/engine/scheduler/capacity.ts` (85-154 and call sites): `fatigueCapacityMultiplier`, `capacitySlipRisk`, `CAPACITY_SLEEP_DEBT_CAP`, `capacityTruthView`.
- `src/farmbench/engine/scheduler/carry-over.ts` (320-399, 520-759): `cancelParityKindForOrder`, `pausedDays`, `overdueDays`, `overdueCancelDue`, `resumeWindowOpen`, `autoResumeDecision`, `applyResumeCancel`.
- `src/farmbench/engine/scheduler/work-orders.ts` (850-929, 1510-1579): `cancelWorkOrder`, `completeWorkOrder`, `sortWorkOrders`.
- `src/farmbench/engine/scheduler/index.ts` (190-269, 2295-2454): `slipForOperator`, Night carryover, overdue bump and auto-cancel, automation ordering.
- `src/farmbench/engine/shop.ts` (230-489): `maintenanceDue`, `openRepairJob`, `completeRepairJob` (service resets interval stamp and odometer; repair does not).
- `src/farmbench/engine/finance/lending-night.ts`: `advanceWasteNightTick` call in `settlementSweepsNight`.
- `src/farmbench/engine/labor-system.ts` (375-444): `advanceOwnerWellbeingTick` and the implicit rest day.
- `src/farmbench/engine/finance-upkeep.ts` (40-149): persisted annual cap high-water mark.
- `src/farmbench/engine/ledger.ts` (140-269): `postLedgerEntry` once-key short-circuit and balance assertion.
- `src/farmbench/engine/scoring.ts` (1020-1169): `computeNav`, haircuts, policy hash.
- `src/farmbench/engine/food-safety.ts` (880-999): `lotConsumptionBlock`, `sharedOutletLotBlock`, outlet vocabulary.
- `src/farmbench/engine/livestock-sale-gate.ts` (60-179, 460-589): gate codes, `livestockSaleEnablingTool`, `livestockSaleGate`.
- `src/farmbench/engine/state/herd-state.ts` (235-294): milking fields and their documented meaning.
- `src/farmbench/engine/observe-alerts.ts` (560-709, 1085-1124, 1835-1894, 2980-3099, 4100-4189, 4540-4619): `namedDeadlines`, service due deadline, `enterpriseAlerts`, `domainObservationAlerts`, `herdDecisionProjection`, `noticeEnablingTool`, `NOTICE_TOOL_BY_CODE`.
- `src/farmbench/engine/observe-views.ts` (5070-5159): deadline assembly into the observation.
- `src/farmbench/engine/observe.ts` (targeted): `buildObservation` deadline fields.
- `src/farmbench/runner/tool-validation.ts` (1-120): `CALLER_ATTESTATION_ARG_KEYS`, `callerAttestationIgnoredArgs`.
- `src/farmbench/providers/prompt.ts` (targeted): alert ranking, deadline floor, enabling-tool curation, truncation record.
- `src/farmbench/tools/registry/animal-care.ts` (355-714): `husbandry_task` handler (claim before cost, reserve credit, disposal clock).
- `src/farmbench/tools/livestock/registry-livestock.ts` (1800-1919): milk collect writes `missedMilkings: 0`, `milkingsToday`, ordinal.
- `src/farmbench/tools/registry/operations.ts` (90-219, 220-339): waste status preview, `collect_waste`, `record_spill`.
- `src/farmbench/tools/registry/labor.ts` (120-219, 1110-1189, 1360-1479): `applyChoreEffect`, `assign_task` schema and availability, chore effect call.
- `src/farmbench/tools/registry/machinery.ts` (1605-1734): `schedule_maintenance`.
- `src/farmbench/tools/registry/machinery-repair.ts` (30-159): `repair_machine`.
- `src/farmbench/tools/registry/machinery-logistics.ts` (100-229, 540-619): `calibrate_equipment`, `machineryServiceDiagnostics`.
- `src/farmbench/engine/scenario.ts` (200-289, 760-833): opening herd `H-001` and the opening `extendedSystems` (wellbeing only).

## Evidence base consulted

- Read in full or in the relevant sections: `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/scheduler.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/invariants.md`, `lat.md/finance-night.md`, `lat.md/community-welfare.md`, `lat.md/environmental-systems.md`, `lat.md/simulation.md`, `lat.md/compliance-trade.md` (compliance sections), `lat.md/scoring.md` (NAV sections), root `README.md`, `CHANGELOG.md` (Unreleased entries).
- The remaining top-level `lat.md/*.md` files were consulted through targeted grep for the audited symbols (care, waste, milk, service, calibration, paused, wellbeing, deadline, enabling tool). They did not add a clock not already covered by the files above. `lat.md/tests/**` and `lat.md/.cache/**` were excluded as required.

## Authorized probe evidence

None. No probe was authorized. No tool call, dispatcher run, replay, snapshot, 730-day execution or seed-2/3 execution was performed. No tests, lint, typecheck, `lat check`, full checks or live model provider were run. Every verdict is source-derived.

## Replay and year-boundary assertions

- Care ages use `clockOrdinal = yearIndex * 365 + day`, so a day-365 rollover does not reset feed, water, bedding, vet or inspection ages (`care.ts#clockOrdinal`, `#daysSince`).
- Paused and overdue orders use `absoluteRunDay`, so `MACHINE_HOLD_DAYS` (5), `AUTO_CANCEL_PAUSED_DAYS` (21) and `OVERDUE_AUTO_CANCEL_DAYS` (21) agree across the boundary (`carry-over.ts#pausedDays`, `#isPastAutoCancelThreshold`).
- The waste-collection missed marker is keyed on an absolute due ordinal (`waste_collection_missed:<dueOrdinal>`), so the prior year-boundary defect F-02-01 is resolved. However, the due ordinal never advances without a pickup, so only one miss is ever recorded (`F-02-04`).
- The spill liability counter `waste_liability_posted:<spillId>` is deliberately not year-scoped, so a remainder survives rollover (`waste-system.ts#wasteLiabilityPostedKey`).
- The notice-to-comply fine is filtered to the current `yearIndex`, so an overdue notice's debt is dropped at rollover; it is also unreachable because no notice is ever written (`F-02-05`).
- Ledger once-keys are checked in `postLedgerEntry` and again by `assertLedgerBalanced`, so a replayed posting returns the ledger unchanged rather than double-posting.
- `assertStateInvariants` runs after every validated tick and on persisted reads, so a state that violates a clock invariant fails at the boundary instead of surviving silently.

## Prior-finding recheck

| Prior id | Current status | Current evidence |
|---|---|---|
| F-02-01 | Resolved | `advanceWasteNightTick` uses absolute ordinals; no same-year guard remains |
| F-02-02 | Resolved | `upkeepDeferredAccrualCapKey` stores a high-water annual cap |
| F-02-03 | Still open | `careStatus` still leaves `neglected` driven only by `healthPenaltyPerDay`; carried as `F-02-10` |

## Documented contradictions found

| Committed claim | Current source | Consequence |
|---|---|---|
| `lat.md/environmental-systems.md` says Night fines accrue once per due day and an overdue notice fine is charged once through `noticeFineCents` | Night collection branch posts one notice, no fine; notice branch has no notice writer | `F-02-04`, `F-02-05` |
| `lat.md/environmental-systems.md` says dead stock gets a severity-scaled `deadStockDeadlineHours` | Night inspection calls `deadStockDeadlineHours(0.5)` | `F-02-07` |
| `lat.md/livestock.md` says skipping milkings cannot be recovered by a later double session | `collect` writes `missedMilkings: 0` and Night recomputes from the day's session count | `F-02-06` |
| `lat.md/tool-catalog.md` lists `rest_until_fit` at 47.1 as dispatcher-owned | No `rest_until_fit` exists in `src/**`; rest is implicit at under 0.5 owner hours | `F-02-12` |
| `lat.md/community-welfare.md` says a herd with no care ledger is not retroactively punished | Confirmed by source, but this also means an uncared herd never accrues the care penalty | `F-02-10` (documented design, reachability gap) |

## Coverage limits

- The audit is source-first sampling over the omission-clock surfaces named in the prompt, not a full line-by-line review of the engine. Apiary, crop pathology, water rights and the web/operator clients were only touched through their shared gates.
- No runtime evidence exists, so any verdict that depends on actual multi-day progression (gate 10 especially) stays `NOT VERIFIABLE` rather than PASS.
- Standard opening has no dairy herd, no care ledger and no waste seam; dairy and waste clocks are reachable only after purchases or first actions. This is recorded rather than assumed away.
- The 730-day and seeds 2/3 claims are reasoned from absolute-ordinal code and bounded-state code. They would need an authorized fixed-seed dispatcher run to become evidence.

## What would change the verdicts

- An authorized fixed-seed 365-day and 730-day public-dispatcher run at seeds 1/2/3, with waste, dairy and machinery seams present, would test the progression, rollover and terminal-state claims.
- A targeted test of `assign_task feeding_assist` twice in one tick would confirm or refute `F-02-08`.
- A test seeding a `NOTICE_TO_COMPLY` notice would show the year-scoped reader behaviour in `F-02-05`; it would also confirm that no live code creates the notice.
