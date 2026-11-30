# Gate 3 — Progressive and bounded (tractors/tillage)

Wear, breakdown hazard, soil damage and debt grow with hours and exposure under explicit clamps; no instant arbitrary reset or unbounded integer exists.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated `till` passes and wet/saturated work reach the wear/soil path each tick | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Registration/availability predicate | Service clocks: `machineHoursUntilService` (100 h interval), `machineServiceOverdue` (hours or 500 km) | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#MACHINE_SERVICE_DISTANCE_KM` |
| Handler | `breakdownHazard(machine, hours)` rises with condition/hour/neglect/cold-start; `rollBreakdown` resolves it | `src/farmbench/engine/machinery.ts#breakdownHazard`, `#rollBreakdown` |
| Engine mutation | `machineryNeglectUpliftPct` scales wear when overdue; `machineWorkRateFactor` degrades to 0 at grounding (0.8 + band above) | `src/farmbench/engine/machinery.ts#machineryNeglectUpliftPct`, `#machineWorkRateFactor` |
| Scheduler/Night caller | Cold: `coldStartFailureRisk(winterDiesel, freezing)` then `machineColdExposureLossPct` scaled by frozen severity | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#machineColdExposureLossPct` |
| Persisted state | Fuel uplift bounded: `calibrationFuelUpliftPct` caps stacked planter/sprayer/combine/tyres/depth neglect at 1.0; `cultivatorDepthFuelUpliftPct` 3%, `tyreFuelUpliftPct` 8% | `src/farmbench/engine/calibration.ts#calibrationFuelUpliftPct`, `#CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT`, `#SOFT_TYRE_FUEL_UPLIFT_PCT` |
| Observation/alert | Overdue/calibration/grounded alerts escalate (medium/high) as thresholds approach | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Service resets the clocks; calibration clears the debit from the first day it was overdue — no retroactive refund, no free erase of worn condition | `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Buyer/disposal gate | `repairValueGainCents` bounds condition gain; `repairNetNavCents` nets gain against cost | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `#repairNetNavCents` |
| Ledger/NAV settlement | Integer-cent repair/fuel postings; downtime `repairDowntimeDays` and parts `repairPartsDelayDays` bound the debt in days, not open-ended cash | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays` |

Repeated wet tillage compounds compaction and fuel while lowering seedbed quality through
`compactionUplift` + `tillagePolicySettlement`; subsoil damage persists (gate 5) rather
than resetting.

Verdict: **Fully functional**

Evidence class: source-verified
