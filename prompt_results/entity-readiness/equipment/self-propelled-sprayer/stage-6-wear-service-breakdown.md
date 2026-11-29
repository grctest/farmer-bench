# Stage 6 — Wear, service and breakdown — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: service at 100 h / 500 km | `machinery.ts:208,515,213` |
| source-verified: maintenance = 2% of value + 12,000¢ | `machinery.ts#machineMaintenanceCostCents:223-228` |
| source-verified: `breakdownHazard = min(.25, .01 + .15×((100−condition)/100)×min(1,hours/10))`, combined cap .6 | `machinery.ts#breakdownHazard:266-276` |
| source-verified: breakdown sets `outOfService`, readiness 2 days (5 if <20), pauses bound spray orders | `machinery.ts#rollBreakdown`; `entity-readiness-implementation.md:49-51` |
| source-verified: `schedule_maintenance` recovery, missed window has crop consequences | `machinery.ts:1551` |

## Full implementation trace

**Public tool/action.** `schedule_maintenance` (`machinery.ts:1551`), spray work-order tools.

**Registration/availability.** Maintenance registered once; breakdown pauses bound spray orders with a recovery notice.

**Handler → engine mutation.** Hour/odometer thresholds trigger service; `breakdownHazard` rolls `outOfService` with readiness day; maintenance quote/debit from a stable basis.

**Scheduler/Night.** `runScheduledMaintenance` and night fleet pass advance service/wear.

**Persisted state/invariants.** Hours, odometer, service stamps, readiness persist.

**Observation/alert.** Status/alerts disclose service due and breakdown recovery.

**Ledger/NAV/settlement.** Maintenance debits match quotes; repair uses full-condition basis.

## Conclusion

Service, breakdown and recovery are live; a missed spray window carries crop consequences. Evidence class: **source-verified**; no dispatcher probe.
