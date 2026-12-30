# Gate 3 — Progressive and bounded

## Required proof

Wear, hazard, exposure loss and debt grow under clamps with integer cents and no instant reset.

## Trace tuple

| Signal | Formula / bound (source) | Progression | Instant reset? | Measurement | Source symbol | Evidence class |
|---|---|---|---|---|---|---|
| Wear per tick | `wearPoints = min(5, hours * wearFactor * 0.1 * weatherMultiplier * (1 + overloadUplift))`; `wearFactor = (freezing ? 4 : 0.5) * (1+fuelQuality 0..0.1) * (1+fouling 0..0.1)`; `weatherMultiplier` 1 / 1.6 frozen / 2.5 mud / ×1.5 forced override | accumulates every worked tick; engineHours += hours; `condition = max(0, condition - wearPoints)` | No. `withRecomputedResale` cannot raise condition; condition 0 blocks all work | resale falls via `realisticResaleValueCents` (condition × hours/age × 0.25 haircut) | `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#withRecomputedResale`, `#realisticResaleValueCents` | source-verified |
| Breakdown hazard | `breakdownHazard = min(0.25, 0.01 + 0.15 * (100-cond)/100 * min(1, hours/10))`; `machineBreakdownProbability` adds `neglectUplift` (0.002/debt point × weight 1, cap 0.5) + 0.02 overdue-service + `coldStartFailureRisk` (0.25), total cap 0.6 | grows with worn condition, hours, neglect debt points and cold start | No (cap 0.6) | `machineryLedgerDebtPoints` reads `state.upkeep` machinery points; `machineryNeglectUpliftWithLedger` only when machine is in fuel/calibration regime | `machinery.ts#breakdownHazard`, `#machineBreakdownProbability`, `#machineryNeglectUpliftWithLedger`; `machinery-system.ts#machineryLedgerDebtPoints` | source-verified |
| Cold exposure loss | `machineColdExposureLossPct = min(8, severity * (4 + coldRisk*16))`, `severity = clamp((2 - temp)/10)`, then × `max(0.1, 1/(1+count*0.25))`; cap `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` per machine-year | up to 6 nights/year; cumulative loss diminishing but positive | No free reset; per-year count resets (documented machine-year cap) | `coldExposureCount`, `lastColdExposureYearIndex` persisted | `machinery.ts#machineColdExposureLossPct`; `machinery-system.ts#applyMachineColdExposure` | source-verified |
| Service clocks | `machineHoursUntilService = max(0, 100 - (engineHours - lastServiceEngineHours))`; `machineServiceOverdue` true at 0 h or `odometerKm >= 500` | monotone until paid service | resets only by paid service (`runScheduledMaintenance`, `completeRepairJob` service kind) | `lastServiceEngineHours`, `odometerKm` | `machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM` | source-verified |
| Fuel reserve | `fuelBurnAgainstReserve` applies `min(requested, max(0, tank - 5))`; `dry` true if requested > usable; tank never below 5 L | drains monotonically on work; refuel raises | No; no fuel restored except `refuel`/delivery | `fuelTankL`, `lowReserve` | `machinery.ts#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`, `#lowFuelReserveObservation` | source-verified |
| Flat deferred-upkeep accrual | `dailyCents = round(points * 100 / 7)`; `annualCapCents = round(points * 100 * 53)`; per-(year,day,phase) marker; cap high-water keyed by year | grows daily while deferred, stops at cap | No; marker stops replay for the same tick | `programsState.funds[...tick|total|cap]`; integer `Math.round` | `finance-upkeep.ts#applyUpkeepDeferredAccrual`, `#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`, `#upkeepDeferredAccrualAnnualCapCents` | source-verified |
| Time-weighted accrual | `weighted = basePoints * ceil(deferredDays / 7)`; `incremental = weighted - basePoints`; posts `round(incremental * 100 / 7)` **every Night** with no tick marker and no year cap | grows with weeks deferred, then re-posts the same weekly increment nightly (up to 7×) | **Defect (F1):** no once-key and no annual cap; re-enters every Night; also not inclusion in `accrualCentsYtd` | `state.lock` not consulted; ledger grows; controls nothing | `upkeep.ts#upkeepTimeWeightedDebtPoints`, `#postUpkeepTimeWeightedAccrual` | source-verified |

## Verdict

**Partially functional.** Every wear, hazard, cold-exposure and service-clock bound holds under source inspection; the debt layer is not bounded: the time-weighted accrual bypasses `UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP`, lacks a per-tick marker, and can compound up to 7× the intended weekly increment per week. Also, `defer_upkeep` accepts arbitrary caller `debtPoints`, which sets the accrual cap directly (F2).

- Evidence class: source-verified (no runtime probe).
