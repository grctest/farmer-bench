# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | No tool needed; persistence is proven by what later tools read after ticks and after the year rollover. |
| Registration and availability predicate | n/a |
| Handler | `livestock-tick.ts#advanceHerdForTick`; `machinery-system.ts#createMachinerySystem`; `clock.ts#advancePhase`. |
| Engine mutation | Herd fields written on Night are carried forward: `lactationDay`, `scc`, `mastitis`, `missedMilkings`, `tankTempC`, `milkFatPct/milkProteinPct`, `treatments`, `incident`, `fedTMRUntilYear/Day`, `tankMachineId`, `milkingParlorMachineId`. Machine fields: `condition`, `engineHours`, `calibrationDays`, `outOfService`, `readyTick`, `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `lastServiceEngineHours`, `odometerKm`, `coldExposureCount`, `spill`. Milk lots keep frozen `grade`, `scc`, `netPriceMultiplier`. |
| Scheduler/Night caller | Every phase tick; year rollover is `advancePhase` only (day 365 -> day 1, yearIndex + 1). |
| Persisted state | As above; no reset writer was found in the livestock or machinery Night passes for condition, hours, SCC, mastitis, tank temperature, incident severity/history, calibration stamps or withdrawal. |
| Observation/alert | The same status readers publish the carried values; `machineLaidUpForYear` is year-scoped so a prior-year lay-up does not leave a phantom slot. |
| Recovery action | Paid paths remain available across the boundary. |
| Buyer/disposal outlet | The sale gate reads the same persisted stamps. |
| Ledger/NAV settlement | Ledger and NAV read persisted state; no year-boundary repricing was found. |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/machinery.ts#machineLaidUpForYear`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`. |
| Evidence class | source-verified (365-day boundary); 730-day carryover not executed |

**Verdict: PASS for persistence, with one reference-integrity exception.**

No silent reset was found: the rollover advances the clock only, and the fields above are ordinary persisted state read by later ticks. Lay-up is deliberately year-scoped for scheduling (`machineLaidUpForYear` compares `layUpYearIndex` to the current year; `layUpThroughYearIndex` keeps cold-weather cover), so next season starts without phantom capacity.

The exception is FB-10-02: `herd.tankMachineId` is persisted but not referentially checked, so it can survive after the tank is sold and continue to gate collection. That is persistence of a stale paired reference, not a reset.
