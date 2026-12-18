# Gate 5 - Persistent

**Verdict: PARTIAL.** Ages, overdue stamps, wear hours, missed sessions, debt and grade are persisted on the herd, machine, order and funds seams and survive snapshots. The notice-to-comply fine clock is year-scoped and loses its debt at rollover (`F-02-05`); the missed-milking counter is persisted but overwritten by the next collect (`F-02-06`).

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days; 730-day reasoning is from absolute-ordinal code, not executed. No runtime probe.

## Persistence by clock

| Clock | Stored field | Rollover behaviour | Silent reset / re-age | Exact symbol | Evidence |
|---|---|---|---|---|---|
| Care ages | `care.lastFed/Water/Bedding/Vet/Inspection/Shear{YearIndex,Day}` | `daysSince = yearIndex*365+day - stamp`; keeps ageing across the year line | none found; a chore resets only its own stamp, health already lost stays | `care.ts#clockOrdinal`, `#daysSince` | source-verified |
| Care history | `care.recentTasks` bounded to 20 | keeps year/day/phase | oldest rows roll off; disposal pairing can undercount after 20 (see `F-02-07`) | `care.ts#MAX_CARE_TASK_RECORDS` | source-verified |
| Health episode | `HealthEpisodeState.startedYearIndex` | preserved on herd seam | none | `state/foundation-seams.ts#HealthEpisodeState` | source-verified |
| Missed milkings | `HerdState.missedMilkings` | persisted through rollover and dry-off; reset at calving | **`collect` writes 0**; Night recomputes from the day's sessions | `herd-state.ts#HerdState.missedMilkings`, `registry-livestock.ts` collect | source-verified; gap `F-02-06` |
| SCC / mastitis | `HerdState.scc`, `mastitis` | persisted; SCC decays at Night but floors at 80 | treatment clears cases; calving resets | `dairy-operations.ts#mastitisSccUplift` | source-verified |
| Tank temperature | `HerdState.tankTempC` | persisted | service/cooling recovers temperature, not dumped-milk loss | `dairy-operations.ts#nextTankTempC` | source-verified |
| Work order pause | `pausedDay`, `pausedYearIndex`, `dueDay`, `dueYearIndex`, `overdueBumps` | `pausedDays` and `overdueDays` use absolute run days | none found; cap of exactly 21 days cancels on both paths | `carry-over.ts#pausedDays`, `#isPastAutoCancelThreshold` | source-verified |
| Machine hours | `engineHours`, `lastServiceEngineHours`, `odometerKm`, `condition` | persisted | service resets interval stamps and odometer, never engine hours; repair never rewinds | `machinery.ts#machineHoursUntilService` | source-verified |
| Calibration | `calibrationDays[kind]` | persisted ordinal | re-calibration overwrites one kind only | `calibration.ts#calibrationOverdue` | source-verified |
| Waste collection marker | `programsState.applications` `waste_collection_missed:<dueOrdinal>` | absolute due ordinal (prior year-boundary defect fixed) | no re-age because no new due ordinal is ever derived without a pickup | `waste-system.ts#advanceWasteNightTick` | source-verified; gap `F-02-04` |
| Spill liability | `programsState.funds[waste_liability_posted:<spillId>]` | **not year-scoped**, remainder survives rollover | none | `waste-system.ts#wasteLiabilityPostedKey` | source-verified |
| Notice-to-comply fine | none persisted per notice; marker `waste_notice_fine:<year>:<day>` | reader filters `candidate.yearIndex === clock.yearIndex` | **debt is dropped at rollover**; only the first current-year notice is read | `waste-system.ts#advanceWasteNightTick` notice branch | source-verified; gap `F-02-05` |
| Owner workload | `wellbeing.fatigue/sleepDebt/stress/consecutiveWorkDays` | persisted on `extendedSystems` | rest reduces fatigue and resets consecutive days; incident history is not stored | `wellbeing-system.ts#advanceOwnerWellbeing` | source-verified |
| Field history | `FieldState.fieldHistory` | carried by field state | none found | `field-history.ts` | source-verified |
| Dead-stock pairing | death movements + `care.recentTasks` dispose rows + `disposalCompoundedMovementIds` | movement cap 256; care cap 20 | pairing undercounts after the care cap | `livestock-husbandry.ts#disposalCompoundCharge` | source-verified; gap `F-02-07` |

## Snapshot / replay notes
- `assertStateInvariants` runs after every validated tick and on persisted reads (`tick.ts`, `dispatcher.ts`, `run-store.ts`, `run-manifest.ts`, `snapshot-storage.ts`), so a malformed clock field fails at the boundary rather than surviving as silent debt.
- Ledger once-keys are enforced in `postLedgerEntry`: a replayed posting with the same `onceKey` returns the ledger unchanged. No duplicate settlement was found in the traced clocks.
