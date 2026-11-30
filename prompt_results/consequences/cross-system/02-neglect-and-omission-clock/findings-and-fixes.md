# Findings and fixes — neglect and omission clock

## High

### F-02-01 — Owner-overload to capacity end-to-end proof is partial
- Severity: High
- Finding: `advanceOwnerWellbeing`, `isOwnerUnavailable`, `fatigueCapacityMultiplier`, `capacitySlipRisk`, and `capacityInjuryRisk` exist with scheduler readers, but the fatigue-to-slip-to-unavailability-to-payroll chain lacks a single end-to-end traced posting. Exact: `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`.
- Fix: Wire fatigue, sleep debt, slip risk, and unavailability into `capacityResourcesForState` with published bounds; settle injury pay once via `postOwnerDisabilitySickPayOnce`.
- Positive regression: rested owner dispatches at full capacity.
- Negative regression: overwork the owner for a season; assert capacity falls and injury pay posts exactly once.

## Medium

### F-02-02 — Waste and deadstock per-event accrual needs per-path proof
- Severity: Medium
- Finding: `wasteCollectionDue`, `WASTE_COLLECTION_INTERVAL_DAYS`, `deadStockDeadlineHours`, `noticeFineCents`, and capped `wasteNightLiabilityAccrualCents` exist, but once-per-due-day accrual across every waste kind was not exhaustively traced. Exact: `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents`.
- Fix: Accrue fines incrementally once per due day in the Night pass; guard with idempotency stamps.
- Positive regression: on-time pickup accrues nothing.
- Negative regression: miss two pickups; assert two incremental fines, never duplicated on retry.

### F-02-03 — Salvage and collateral outlet parity incomplete
- Severity: Medium
- Finding: Core, donation, and processing outlets share `livestockSaleGate`/`lotConsumptionBlock`, but salvage, insurance, and collateral readers lack verified same-gate calls. Exact: `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`.
- Fix: Route every outlet through the shared gates; add per-outlet parity checks.
- Positive regression: clean lot sells everywhere at grade.
- Negative regression: degraded lot via salvage or collateral is refused or discounted identically.

## Low

### F-02-04 — Run identity is source-derived
- Severity: Low
- Finding: Seed/ruleset/horizon identity asserted from code structure, not executed runs.
- Fix: Record exact dispatcher calls and hashes if a probe is ever authorized.
- Positive regression: fixed-seed replay reproduces clocks.
- Negative regression: mixed rulesets on one leaderboard are rejected.

## Resolved since prior audit

- R-02-01: Exactly-once chore claims now verified — `src/farmbench/engine/care.ts#careTaskClaimedThisTick` and `#careTaskClaimedThisDay` exist with a live caller in `src/farmbench/engine/routine-husbandry.ts`. Prior double-chore gap closed.
- R-02-02: Window auto-cancel parity verified — `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder` and `#AUTO_CANCEL_PAUSED_DAYS` exist and are read by `#autoResumeDecision`. Prior F-04 closed.
- R-02-03: Caller-attestation discard verified — `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` and `#callerAttestationIgnoredArgs` echo and discard caller grade/health claims. Prior attestation gap closed.

## Verified as current (not findings)

- `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#recordCareTask` — care truth with Night readers.
- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `#conditionTrendIsFalling`, `#hungerTierForShare`, `#thirstTierForShare` — reserve clocks.
- `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#dailyMilkKg`, `#milkGrade`, `#dairyTankTick`, `#tankDumpNotice` — milking clock.
- `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineServiceOverdue`, `#machineHoursUntilService` — maintenance debt.
- `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS` — calibration debt.
- `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` — window penalty.
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool` — deadline disclosure.
