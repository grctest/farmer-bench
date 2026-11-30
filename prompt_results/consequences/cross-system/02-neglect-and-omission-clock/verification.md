# Verification — neglect and omission clock (source-only)

No runtime probe was authorized or executed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. No dispatcher calls were made and no seeds were executed; all claims are source-derived.

## Source checks performed

- Read the prompt file, `prompts/consequences/README.md` (10 gates, matrix columns, anti-disappearance/anti-laundering rules), and non-test `lat.md/` truth (`livestock-systems`, `scheduler`, `scoring`, `state-model`), plus root `README.md` and `CHANGELOG.md`.
- Verified every cited `src/...#symbol` with grep/read before citing; only real ids and symbols are used.
- Traced omission surfaces: herd care, reserves, milking, harvest windows, maintenance, waste, owner load, and observation deadlines.

## Symbols verified (live caller confirmed)

`careStatus`, `herdIsNeglected`, `recordCareTask`, `reserveCoverageDays`, `conditionTrendIsFalling`, `hungerTierForShare`, `thirstTierForShare`, `reserveAlerts`, `settleMortality`, `missedMilkingFactor`, `dailyMilkKg`, `milkGrade`, `dairyTankTick`, `tankDumpNotice`, `TANK_TEMP_SAFE_MAX_C`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `autoResumeDecision`, `AUTO_CANCEL_PAUSED_DAYS`, `resumeConditionsMet`, `MACHINE_HOLD_DAYS`, `applyMachineWear`, `breakdownHazard`, `machineServiceOverdue`, `machineHoursUntilService`, `MACHINE_SERVICE_INTERVAL_HOURS`, `calibrationOverdue`, `CALIBRATION_KINDS`, `wasteCollectionDue`, `WASTE_COLLECTION_INTERVAL_DAYS`, `deadStockDeadlineHours`, `noticeFineCents`, `recordViolation`, `FILING_AUDIT_DAY`, `namedDeadlines`, `noticeEnablingTool`, `herdDecisionProjection`, `buildObservation`, `buildDayPrompt`, `advanceOwnerWellbeing`, `isOwnerUnavailable`, `postLedgerEntry`, `computeNav`, `lotConsumptionBlock`, `livestockSaleGate`.

## Year-boundary and replay assertions (source-derived, not executed)

- Care ages and health-episode started-year stamps survive day 365; a later single chore cannot erase accumulated penalty.
- Empty reserves stay empty; head loss posts once as integer debt.
- Missed milkings, warm-tank grade, and pickup misses carry into the next year.
- Service hours, odometer, and calibration debt are not rewound by repair or rollover.
- Cancelled windows stay cancelled; no phantom completion on rollover.
- Uncovered liabilities survive rollover without re-fine.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730-day multi-season assertions source-derived; `realism_v1` only where per-animal or zone detail matters). Nothing is claimed as `runtime-probed`.

## Explicitly unverified

- Actual dispatcher success paths, double-chore idempotence, and owner-overload capacity coupling beyond traced readers.
- Second-season and 730-day terminal state; asserted from canonical order, not executed runs.
- Any clock with a deadline but no traced mutation is recorded as a gap.
