# Gate 3 — Progressive and bounded (tractors and drawbar implements)

Wear, breakdown hazard, fuel uplift, soil damage and debt grow with hours and exposure under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Repeated till passes scale depth/spacing effects with clamps | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (depth ratio, spacing clamp 1.5) |
| Registration/availability | Service intervals bound neglect: 100 h and 500 km | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM` |
| Handler | Neglect uplift and overdue flags derive from clocks | `src/farmbench/engine/machinery.ts#machineryNeglectUpliftPct`, `#machineServiceOverdue`, `#machineHoursUntilService` |
| Engine mutation | Breakdown probability combines condition/hours/neglect/cold | `src/farmbench/engine/machinery.ts#breakdownHazard`, `#rollBreakdown`, `#coldStartFailureRisk` |
| Scheduler/Night caller | Night fire probability 0.02 annualised per tick, capped paths | `src/farmbench/engine/machinery-system.ts#MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`, `#createMachinerySystem` |
| Persisted state | Work-rate factor degrades with condition; grounded gate is boolean | `src/farmbench/engine/machinery.ts#machineWorkRateFactor`, `#machineGrounded` |
| Observation/alert | Calibration overdue drives bounded fuel/seed uplifts | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#cultivatorDepthFuelUpliftPct`, `#tyreFuelUpliftPct`, `#calibrationFuelUpliftPct` |
| Recovery action | Repair quotes, parts delays and downtime days are bounded integers | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#dealerRepairQuoteCents` |
| Buyer/disposal gate | Cleanup cost fixed at 4,500c; spill quote/share bounded | `src/farmbench/engine/emergency-response.ts#MACHINE_FIRE_CLEANUP_COST_CENTS`, `src/farmbench/engine/machinery.ts#machineSpillCleanupQuoteCents`, `#machineSpillSpreadShare` |
| Ledger/NAV settlement | Repair nets gain against cost; NAV via scoring | `src/farmbench/engine/machinery.ts#repairValueGainCents`, `#repairNetNavCents`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
