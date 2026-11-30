# Findings and fixes — neglect and omission clock

## Critical

None verified at source-only depth. No state-corruption, harness-crash, or money-mint path is claimed.

## High

### F-01 — Double-chore and double-milking idempotence not proven source-only
- Severity: High
- Finding: `missedMilkingFactor` caps yield and `careStatus` re-stamps one task age per call on the paths traced, but a same-tick double chore or double milking that erases two days of debt was not exhaustively excluded source-only. See `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `src/farmbench/engine/care.ts#recordCareTask`.
- Fix: Enforce one paid stamp per task per tick/day in `recordCareTask` and cap recovery gain at one day of aging; document in `lat.md/livestock-systems.md`.
- Positive regression: timely daily chores keep the herd steady at routine cost.
- Negative regression: skip three days then triple-chore; assert two days of penalty remain.

### F-02 — Owner-overload to capacity coupling is partial
- Severity: High
- Finding: `advanceOwnerWellbeing` and `isOwnerUnavailable` exist with scheduler readers, but the full fatigue-to-slip-to-unavailability chain and its payroll settlement were not completely traced source-only.
- Fix: Wire fatigue, sleep debt, slip risk, and unavailability into `capacityResourcesForState` with published bounds; settle injury pay once.
- Positive regression: rested owner at full capacity.
- Negative regression: overwork the owner for a season; assert capacity falls and pay posts once.

## Medium

### F-03 — Waste and deadstock deadline writers are thin
- Severity: Medium
- Finding: `wasteCollectionDue`, `WASTE_COLLECTION_INTERVAL_DAYS`, `deadStockDeadlineHours`, and `noticeFineCents` exist, but the once-per-due-day accrual and the inspection-lottery reader need per-path proof.
- Fix: Accrue fines incrementally once per due day in the Night pass; guard with idempotency stamps.
- Positive regression: on-time pickup accrues nothing.
- Negative regression: miss two pickups; assert two incremental fines, never duplicated on retry.

### F-04 — Harvest-window auto-cancel parity across order kinds
- Severity: Medium
- Finding: `autoResumeDecision` with `AUTO_CANCEL_PAUSED_DAYS` cancels instead of completing on the traced path, but parity across planting, harvest, and zone-commit orders needs per-kind proof.
- Fix: Route all pausable orders through the same cancel path; add per-kind regression tests.
- Positive regression: resume in time; work continues.
- Negative regression: pause past the cap; assert cancellation with no phantom completion or coverage mint.

## Low

### F-05 — Run identity recorded as source-derived
- Severity: Low
- Finding: Seed/ruleset/horizon identity asserted from code structure, not executed runs.
- Fix: Record exact dispatcher calls and hashes if a probe is ever authorized.
- Positive regression: fixed-seed replay reproduces clocks.
- Negative regression: mixed rulesets on one leaderboard are rejected.

## Verified as current (not findings)

- `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#recordCareTask` — care truth with live writers and Night readers.
- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `#conditionTrendIsFalling`, `#hungerTierForShare`, `#thirstTierForShare`, `#reserveAlerts` — reserve clocks.
- `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#dailyMilkKg`, `#milkGrade`, `#dairyTankTick`, `#tankDumpNotice`, `#TANK_TEMP_SAFE_MAX_C` — milking clock.
- `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `src/farmbench/engine/machinery-system.ts#applyMachineWear`, `#machineServiceOverdue` — maintenance debt.
- `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS` — calibration debt.
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#AUTO_CANCEL_PAUSED_DAYS`, `#resumeConditionsMet` — window clock.
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`, `#herdDecisionProjection` — deadline disclosure.
- `src/farmbench/engine/waste-system.ts#noticeFineCents`, `#WASTE_COLLECTION_INTERVAL_DAYS` — fine accrual.
- `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `#isOwnerUnavailable` — owner load.
