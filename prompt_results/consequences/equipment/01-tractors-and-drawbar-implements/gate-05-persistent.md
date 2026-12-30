# Gate 5 — Persistent

**Verdict: Fully functional.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | Any mutation (work order completion, refuel, configure, service, repair, lay-up) then a full tick / phase / year advance. |
| Registration / availability predicate | Persisted state is read on the next tick by the same resolvers (`machineServiceOverdue`, `calibrationOverdue`, `implementFoulingPct`, `tillagePolicyFor`, `compactionYieldFactor`, `machineSaleQuoteCents`). |
| Handler | Night ticks mutate but never reset condition, hours or soil; the only resets are the explicit paid `runScheduledMaintenance` (service clocks + condition) and `calibrate_equipment` (ordinal stamp). |
| Engine mutation | `applyMachineWear`, `applyMachineColdExposure`, `applyFieldOperationCompletion`, `tillagePolicySettlement`, `stampMachineFuelQuality` (dormant). |
| Scheduler / Night caller | `createMachinerySystem` + `advanceIncidentsNight`; the calendar boundary shifts `yearIndex` but leaves absolute ordinals intact. |
| Persisted state | See list below — none is cleared at Day 365 → Day 1 except the intentional year-scoped counters. |
| Observation / alert | After rollover, `get_machinery_status` still reads the lowered condition, governed hours and stale calibration; `get_field_status` still reads compaction / residue. |
| Recovery action | Service, repair, calibrate, clean, lay-up; none is auto-granted at rollover. |
| Buyer / disposal gate | The post-rollover `machineSaleQuoteCents` consumes the persisted condition/hours. |
| Ledger / NAV settlement | NAV re-derives from the same condition; deferred upkeep ledger entries persist in `upkeep.items`. |
| Exact symbols | `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`, `#runScheduledMaintenance`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`; `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`. |
| Evidence class | source-verified. |

## What survives vs what is year-scoped

**Persists across tick, phase and crop-year rollover (no silent reset):**
`condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`,
`lastServiceOdometerKm`, `calibrationDays` (absolute day ordinals),
`fuelTankL`, `fuelContaminationPct` (dormant), `winterDiesel`,
`outOfService`/`readyTick`, `lastCleanoutDay/YearIndex` (aging keeps growing),
`FieldState.compaction`, `deepCompaction` (carries to 0.9/yr under absolute
ordinals), `rootingDepthCm`, `residueKgHa`, `weedSeedbank`, `seedbedQuality`
(same-year gate), `lastTillageYearIndex`, `lastTillageDay`, and `upkeep.items`
debt.

**Year-scoped by design (no phantom next-season slot):**
`coldExposureCount` (keyed by `lastColdExposureYearIndex`), `laidUp` /
`layUpYearIndex` (`laidUpForYear` requires the current year; auto lay-up is
charged each winter), `sprayerLayUp` and the tillage/seedbed same-year gates.

## Year-boundary assertions (source-derived)

1. `deepCompaction` carries by absolute ordinal span (`DEEP_COMPACTION_CARRYOVER_ID`)
   and is disclosed with `DEEP_COMPACTION_ENABLING_TOOL` — no drop on Jan 1.
2. `laidUp` from the previous year does not satisfy `layUpCoverActive` in the
   new year, so the next winter needs a new paid lay-up (no free capacity).
3. Calibration `lastCalibratedOrdinal` is an absolute day; the 365-day
   `CALIBRATION_INTERVAL_DAYS` comparison stays overdue into year 2.
4. Condition loss from cold exposure, breakdown or till is not healed by the
   rollover; only paid repair restores it.
