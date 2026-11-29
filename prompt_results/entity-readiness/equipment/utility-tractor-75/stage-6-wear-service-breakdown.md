# Stage 6 — Wear, service and breakdown — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: service at 100 h / 500 km | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:208`, `#MACHINE_SERVICE_DISTANCE_KM:515`, `#machineHoursUntilService:213` |
| source-verified: maintenance = 2% of value + 12,000¢ | `machinery.ts#machineMaintenanceCostCents:223-228` |
| source-verified: `breakdownHazard = min(.25, .01 + .15×((100−condition)/100)×min(1,hours/10))`; combined cap .6 | `machinery.ts#breakdownHazard:266-276` |
| source-verified: breakdown sets `outOfService`, readiness 2 days (5 if condition <20) | `machinery.ts#rollBreakdown`; `machinery-system.ts` |
| source-verified: `schedule_maintenance` is the recovery tool | `machinery.ts#schedule_maintenance:1551` |

## Full implementation trace

**Public tool/action.** `schedule_maintenance` (`machinery.ts:1551`), work-order tools.

**Registration/availability.** Maintenance tool registered once; breakdown pauses bound orders with an actionable notice.

**Handler → engine mutation.** `machineHoursUntilService` and odometer thresholds trigger service; `breakdownHazard` rolls `outOfService` and readiness day; maintenance quotes/debits from a stable value basis.

**Scheduler/Night.** `runScheduledMaintenance` and the night fleet pass advance service/wear (`machinery-system.ts:218`).

**Persisted state/invariants.** Hours, odometer, service stamps, out-of-service/readiness persist.

**Observation/alert.** Status and alerts disclose service due and breakdown recovery.

**Ledger/NAV/settlement.** Maintenance debits match quotes; repair uses full-condition basis (`machinery.ts:400,477,912`).

## Conclusion

Service, breakdown and recovery are live with exact constants. Evidence class: **source-verified**; no dispatcher probe.
