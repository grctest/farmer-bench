# Verification — neglect and omission clock

No runtime was re-probed. No tests, lint, typecheck, `lat check`, full checks, or live providers were executed. All claims are source-derived or committed-artifact; none are runtime-probed.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md`.
- Read non-test `lat.md/*.md` docs plus root `README.md` and `CHANGELOG.md` for the implementation map.
- Traced care, reserves, milking, maintenance, calibration, windows, carry-over, waste, wellbeing, capacity, deadlines, observation, and settlement seams.
- Verified every cited `src/...#symbol` with source search; only existing symbols are cited. Missing items are labeled MISSING.

## Symbols verified (selection)

`care.ts#careStatus`, `#herdIsNeglected`, `#recordCareTask`, `#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `#MAX_CARE_TASK_RECORDS`, `livestock-reserves.ts#reserveCoverageDays`, `#conditionTrendIsFalling`, `#hungerTierForShare`, `#thirstTierForShare`, `dairy-operations.ts#missedMilkingFactor`, `#dailyMilkKg`, `#milkGrade`, `#dairyTankTick`, `#tankDumpNotice`, `#TANK_TEMP_SAFE_MAX_C`, `machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineServiceOverdue`, `#machineHoursUntilService`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS`, `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `scheduler/work-orders.ts#createWorkOrder`, `#advanceWorkOrder`, `scheduler/carry-over.ts#autoResumeDecision`, `#cancelParityKindForOrder`, `#resumeConditionsMet`, `#AUTO_CANCEL_PAUSED_DAYS`, `#MACHINE_HOLD_DAYS`, `waste-system.ts#wasteCollectionDue`, `#WASTE_COLLECTION_INTERVAL_DAYS`, `#deadStockDeadlineHours`, `#noticeFineCents`, `#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS`, `wellbeing-system.ts#advanceOwnerWellbeing`, `#isOwnerUnavailable`, `#postOwnerDisabilitySickPayOnce`, `#heroScheduleDetected`, `scheduler/capacity.ts#fatigueCapacityMultiplier`, `#capacitySlipRisk`, `#capacityInjuryRisk`, `#capacityResourcesForState`, `observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`, `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`, `#scoreFarmRun`.

## Year-boundary and replay assertions (source-derived, not executed)

- Care ages, missed sessions, wear hours, overdue stamps, fines, and grade persist across tick, phase, and day-365 rollover by snapshot construction; no silent reset path was found on traced seams.
- Exactly-once keys and capped Night accruals block double-post on retry by construction.
- Canonical tick order plus hash-on-commit supports deterministic replay; no executed replay hash is claimed.

## Run identity

Seeds 1, 2, 3; standard ruleset; full observability; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 for multi-season neglect). No probe authorized; no hashes to record.

## Explicitly unverified

- Executed dispatcher behavior at any seed; owner-overload payroll end-to-end posting; per-kind window parity across all order types; salvage/insurance/collateral outlet parity. Recorded as gaps, not passes.
