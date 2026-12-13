# Verification

## Method

Source-only audit of `/workspace/farmer-bench` (git HEAD `688b1b415`). No test, lint, typecheck, `lat check`, dispatcher probe or live provider was run. Every claim is source-verified or committed-artifact.

## Authorized probe evidence

None. Runtime behaviour is **not re-probed** in this audit.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Omission-clock anchors exist | `grep` for exported symbols | All present: `careStatus`, `herdIsNeglected`, `daysSinceFed/Water/Vet`, `penCleaningDueDays`, `reserveCoverageDays`, `conditionTrendIsFalling`, `hungerTierForShare`, `thirstTierForShare`, `settleMortality`, `missedMilkingFactor`, `dailyMilkKg`, `milkGrade`, `dairyTankTick`, `tankDumpNotice`, `finalPlantingCoverage`, `autoResumeDecision`, `AUTO_CANCEL_PAUSED_DAYS`, `machineHoursUntilService`, `machineServiceOverdue`, `applyMachineWear`, `breakdownHazard`, `calibrationOverdue`, `wasteCollectionDue`, `deadStockDeadlineHours`, `noticeFineCents`, `advanceOwnerWellbeing`, `workOrderSlipRate`, `fatigueCapacityMultiplier`, `capacitySlipRisk`, `wasteNightLiabilityAccrualCents`, `careTaskClaimedThisTick`, `careTaskClaimedThisDay`, `cancelParityKindForOrder` |
| Care penalty reaches health | read `livestock-tick.ts:576-584` | `otherCarePenalty` is gated on `!herdHasTickReserves` (F1) |
| Missed milking is capped | read `livestock-tick.ts:1015-1040`, `dairy-operations.ts:171` | `missed` capped at 3; factor `max(0, 1 - missed*0.15)` |
| Auto-cancel is persisted | read `scheduler/index.ts:2149-2159,2287,2338` | `cancelWorkOrder` applied for resume-plan cancel, stale pause and overdue |
| Pause age handles missing year | read `carry-over.ts:381-392` | `== null` guard falls back to same-crop-year (prior F2 resolved) |
| Waste collection miss mutates what | read `waste-system.ts:483-520` | Notice + applications marker only; no ledger/standing change (F3) |
| Notice-to-comply writer | `grep NOTICE_TO_COMPLY src` | Only the constant and the reader at `:594`; no writer in `src/` (F3) |
| Spill liability once/capped | read `waste-system.ts:270-330,562-575` | Per-year stamp and per-tick cap |
| Owner wellbeing is called | `grep advanceOwnerWellbeing` | `labor-system.ts:394-420,641,1193` |
| Care ring bound | read `care.ts` | `MAX_CARE_TASK_RECORDS = 20` (`:169`), slice (`:579`) |
| Bedding-only ledger | read `care.ts:550-579`, `:318-320` | Only the performed task's stamps are written (F6) |
| Implementation-map docs | directory listing | Four named documents absent (coverage caveat) |

## Replay and year-boundary assertions (source-derived, not executed)

- Seeds 2/3: deterministic order plus seeded draws; no replay run.
- 730 days: all clocks store absolute year/day pairs or monotone counters; the pause TTL explicitly uses absolute run days. No replay run.
- `realism_v1` per-animal detail was not exercised; standard `herd` detail is the audited mode.

## Explicit non-re-probed statements

- No tool was invoked, no dispatcher call was made, no provider was called.
- No test/lint/typecheck/`lat check` was run (batch rules).
- F1–F6 are static source findings; their runtime impact (double cash, missed penalty) is inferred from code.
- The economic results are source conclusions from the ledger/NAV fold, not measured outcomes.
