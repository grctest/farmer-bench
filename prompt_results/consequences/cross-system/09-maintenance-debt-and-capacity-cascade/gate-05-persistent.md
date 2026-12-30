# Gate 5 — Persistent

## Required proof

Hours, condition, debt, repair jobs, contamination and capacity loss survive documented ticks, phases and crop years.

## Year-boundary trace tuple (day 365 → next crop-year day 1)

| Fact | Persisted field | Rollover behaviour | Reader in new year | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Condition / resale | `machinery.machines[].condition`, `resaleValueCents`, `fullConditionValueCents` | no reset; no year-gated heal | `computeNav` sums `resaleValueCents`; `get_machinery_status`; sale quote | `scoring.ts#computeNav`, `machinery.ts#machineSaleQuoteCents` | source-verified |
| Engine hours / odometer | `engineHours`, `lastServiceEngineHours`, `odometerKm` | no reset; only paid service writes `lastServiceEngineHours`/`odometerKm = 0` | `machineHoursUntilService`, `machineServiceOverdue`, `maintenanceDue` | `machinery.ts#machineHoursUntilService`, `shop.ts#maintenanceDue` | source-verified |
| Service flags | `maintenanceScheduled` | persists; cleared by a successful (cost-affordable) service or short-cash branch | `runScheduledMaintenance` | `machinery-system.ts#runScheduledMaintenance` | source-verified |
| Repair jobs / parts | `extendedSystems.shop.jobs`, `.parts`, `.bayHours` | persist; `arrivesDay` compared via absolute ordinals (`yearIndex*365 + day`); job `readyYearIndex/readyDay` persists | `completeRepairJob`, `onHandParts`, `shopAlerts` | `shop.ts#completeRepairJob`, `#onHandParts` | source-verified |
| Repair downtime fields | `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds` | persist; `readyTick` is absolute ticks (not per-year) | `completeReadyRepairs` | `machinery-system.ts#completeReadyRepairs` | source-verified |
| Work orders | `status`, `pausedDay`, `pausedYearIndex`, `progressPct`, coverage runs | pause age uses absolute run days when `pausedYearIndex` present; auto-cancel at 21 days; never silently completes | `pausedDays`, `autoResumeDecision`, `isPastAutoCancelThreshold` | `carry-over.ts#pausedDays`, `#autoResumeDecision`; `scheduler/index.ts` carryover | source-verified |
| Capacity loss | derived from machine status each tick | same derivation next year; `machineLaidUpForYear` only excludes the lay-up year; a failed/grounded unit stays lost | `capacityResourcesForState` | `scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Cold exposure | `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct` | per-machine-year cap resets by design; risk cleared on warm night | `applyMachineColdExposure` | `machinery-system.ts#applyMachineColdExposure` | source-verified |
| Upkeep debt | `upkeep.items[].status/deferredFromDay`, `programsState.funds` tick/total/cap | flat accrual keeps posting; per-year cap key is new each year; **time-weighted accrual** computes `max(0, day - deferredFromDay)` and resets to 0 across the rollover because `deferredFromDay` is a crop-year day with no year stamp (F3) | `applyUpkeepDeferredAccrual`, `postUpkeepTimeWeightedAccrual` | `upkeep.ts#upkeepTimeWeightedDebtPoints` | source-verified |
| State identity | `stateHash = canonicalHash(state)`; `writeSnapshotImpl` stores raw sha256 of `canonicalStringify(state)` and dedupes on `(run_id, tick, state_hash)` | snapshot read recomputes digest; `assertStateInvariants` rejects invalid rows | snapshot read / replay | `facade.ts#stateHash`; `snapshot-storage.ts#writeSnapshotImpl` | source-verified |

## Persistence verdict

- **Persistent: Functional** for machine condition/hours/odometer, repair jobs, parts, work orders, capacity loss and ledger.
- **Defect F3** breaks the time-weighted component of deferred-upkeep debt at the crop-year boundary: the item stays deferred and its flat accrual continues, but `deferredFromDay` has no year index so the time-weighted "weeks deferred" term becomes `max(0, newDay - oldDay)`, returning to zero for most of the new year.
- **Defect F1** (time-weighted posting) means the debt that does persist also re-posts nightly.
- No reset of condition, hours, odometer or repair debt was found at day 365; `capacityResourcesForState`, `autoResumeDecision`, `computeNav` and `assertStateInvariants` read the same persisted fields in the new year.
- Evidence class: source-verified (no runtime probe).
