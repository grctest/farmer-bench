# Gate 5 - Persistent

Do wear, hours, calibration, seed debt, compaction, failed/thin stands and crop-year history
survive their documented boundaries?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | no reset tool exists; persistence is by absence of a clearing caller **[source-verified]** |
| Registration/availability predicate | `machineLaidUpForYear(machine, yearIndex)` compares the stored year; `calibrationOverdue` compares absolute ordinals |
| Handler | `engine/machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`; `engine/crop-completion.ts#applyPlantCompletion` |
| Engine mutation | `applyMachineWear` writes condition/engineHours; `calibrateToolEntry` writes `calibrationDays`; `applyPlantCompletion` writes `field.compaction` |
| Scheduler/Night caller | `engine/scheduler/index.ts#createSchedulerSystem`; `engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | `MachineState.condition/engineHours/lastServiceEngineHours/calibrationDays/layUpYearIndex`, `FieldState.compaction/deepCompaction/fieldHistory/zoneHistories`, inventory seed lots, `harvestSummaries`, ledger receivables/payables |
| Observation/alert | service/calibration notices, field history and rotation advisories, `deepCompactionCarryoverAlerts` |
| Recovery action | service, repair, calibrate, till/deep-rip, terminate/replant |
| Buyer/disposal gate | resale/collateral reads persisted condition and hours |
| Ledger/NAV settlement | machinery NAV from persisted resale; soil-quality NAV from persisted compaction |
| Exact source symbol | `engine/soil-grading.ts#deepCompactionCarryover`; `engine/machinery.ts#machineLaidUpForYear` |
| Evidence class | source-verified |

## Boundary table

| Quantity | Boundary | Persistence behavior |
|---|---|---|
| Machine condition/hours | day 365 -> day 1 | carried on `MachineState`; no year-index branch clears them |
| `calibrationDays[kind]` | 365-day interval | stored as absolute `yearIndex * 365 + day`; a day-1 stamp becomes overdue at the next year's day 1, not reset |
| Lay-up | crop year | `laidUp`/`layUpYearIndex` cleared only by year comparison, `unlay_machine` or `draw_machine_from_layup` |
| Field compaction | season | persisted on `FieldState`; reduced only by real tillage (`applyFieldOperationCompletion`) |
| Deep compaction | year boundary | `DEEP_COMPACTION_ANNUAL_PERSISTENCE` 0.9 per crop year on absolute ordinals |
| Failed/thin stand | until cleared | `cropStand.stage = 'failed'` / `replantRecommended` persists; only terminate or replant replaces it |
| Field history | four seasons | `fieldHistory` bounded to the last four seasons, zone histories merged |
| Harvest summaries | four crop years | `HARVEST_SUMMARY_RETENTION_YEARS` |
| Seed consumption marker | run | `inputMarketSeedConsumption.workOrderIds` persists and blocks re-consumption |
| Receivables/liabilities | year | ledger postings; custom-work late liability goes to `accounts_payable` |

## Gate-specific proof

- No clock-advance branch resets machinery fields: year rollover only changes
  `clock.yearIndex/day`; machinery passes read the year to decide lay-up and lease expiry.
- A planter calibrated on day 1 stays valid through day 365 (`364 < 365`) and is overdue on
  the next year's day 1 (`365 >= 365`), so the second season starts with the 12% seed-error
  branch unless recalibrated.
- Deep compaction is clamped to `[0,1]` and disclosed with absolute ordinals, so a
  365 -> 1 crossing neither invents nor drops it.
- The 730-day claims above are source-derived; no 730-day run was executed (no probe
  authorized).

**Verdict: Fully functional** (source-derived). Nothing in the source resets the audited
planter state at a phase, year or snapshot boundary; runtime confirmation at 730 days is not
available in this audit.
