# Gate 5 — Persistent

**Verdict: pass.**

Hours, condition, debt, repair jobs and capacity loss survive ticks, phases and
the crop-year boundary.

| Field | Trace |
|---|---|
| Public tool/action and schema | `schedule_maintenance`; work-order tools; `manage_shop` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `MachineState` fields persist through `createMachinerySystem`; `layUpProtectionActive`/`layUpCoverActive` compare `layUpYearIndex`/`layUpThroughYearIndex` to `clock.yearIndex`; `repossessExpiredLeases` uses `dayOrdinal` so expiry survives rollover |
| Scheduler/Night caller | `capacityResourcesForState` reads `machineLaidUpForYear(machine, clock.yearIndex)`; `autoResumeDecision` ages pauses with `absoluteRunDay` |
| Persisted state | condition, engineHours, odometerKm, lastServiceEngineHours, partsStatus, workshopJobId, readyTick, laidUp/layUpYearIndex/layUpThroughYearIndex, spilled/cleanup flags, deferred-accrual markers in `programsState.funds` |
| Observation/alert | `MACHINE_COLD_EXPOSURE`, `MAINTENANCE_DEFERRED`, `UPKEEP_DEBT_ACCRUAL` |
| Recovery action | service, repair, parts order, lay-up |
| Buyer/disposal gate | resale and auction read the persisted condition/hours |
| Ledger/NAV settlement | `postLedgerEntry` once-keys (`machine-fire-loss`, `spill-cleanup`, `pivot-fire-exposure`) survive replay |
| Exact source symbol | `src/farmbench/engine/machinery-system.ts#layUpProtectionActive`, `#repossessExpiredLeases`; `src/farmbench/engine/finance-upkeep.ts#upkeepDeferredAccrualTickKey` |
| Evidence class | source-verified |

Notes: deferred-upkeep accrual is keyed per `(year, day, phase)` and per crop year
in `programsState.funds`, so it cannot silently restart inside a year. The
service-clock reset at service is a deliberate clear, not a rollover reset.
