# Gate 5 — Persistent

Condition, hours, odometer, service debt, compaction, residue, seedbed stamps and
fuel/contamination must survive their ticks/phases/years.

**Gate verdict: PARTIAL.** Persistence holds for wear, hours, odometer, soil and
repair debt, but the 500-km/100-h service clock resets condition to 100 (F1), so
wear does not persist across a service. Cleaning contamination cannot persist
because it cannot be created.

## What survives (source-verified)

| State | Persistence | Source |
|---|---|---|
| `condition`, `engineHours`, `odometerKm` | Carried on `MachineState`; no year-boundary reset found in machinery tick or scenario rollover | [[src/farmbench/engine/machinery.ts#applyMachineWear]], [[src/farmbench/engine/machinery.ts#accumulateMachineOdometerKm]] |
| `calibrationDays` ordinals | Absolute day ordinals (`dayOrdinal`), so they survive year wrap; only `calibrate_equipment` overwrites one kind | [[src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry]] |
| `lastServiceEngineHours` | Reset only by service | `runScheduledMaintenance` |
| `outOfService`/`readyTick` | Cleared only when `readyTick <= clock.ticks` or by service | `completeReadyRepairs`, `runScheduledMaintenance` |
| `FieldState.compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `weedSeedbank`, `seedbedQuality`, `lastTillageYearIndex/Day` | Persisted on the field; deep compaction carries at 90%/year across the boundary | [[src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion]], [[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]] |
| `repairResumeWorkOrderIds`, `lastRepairKey/Tick`, `lastFireEventId`, `layUp*` | Persisted on `MachineState`; `layUpThroughYearIndex` is explicitly year-scoped | [[src/farmbench/engine/machinery.ts]] module augmentation, `layUpProtectionActive` |
| Ledger once-keys (`repair`, `machine-fire-loss`, `machine-fire-cleanup`, `spill-cleanup`, leak) | Persisted in the journal and re-checked before posting | [[src/farmbench/engine/ledger.ts#hasLedgerOnceKey]] |

## What does not persist

- **F1:** crossing `MACHINE_SERVICE_DISTANCE_KM = 500` (50 field hours at
  10 km/h) or 100 engine hours triggers `runScheduledMaintenance`, which writes
  condition 100 and clears `outOfService`. Any accumulated wear, mud damage or
  breakdown downtime is erased at that boundary for the flat service fee.
- `fuelContaminationPct`: never written, so it cannot persist (F4).
- `MachineState.spill`: never written (F3).
- `foulingPct`/`lastCleanoutDay`: never written by a reachable action (F2).

## Year-boundary assertion (730-day horizon, source-derived)

No machinery field is reset by year rollover in `clock`/`scenario`; the lay-up
stamps are compared against `clock.yearIndex`, so a prior-year lay-up does not
create a phantom next-season slot ([[src/farmbench/engine/machinery.ts#machineLaidUpForYear]]).
But the deferred-upkeep **asset haircut** is not applied to NAV (F6), so
"neglected asset value" is not actually persistent in valuation even though the
debt points persist.

## Evidence

Source-verified. Year-boundary behavior at 730 days: **not re-probed**.
