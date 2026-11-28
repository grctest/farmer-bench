# Stage 6 — Wear, service and breakdown — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: service at 100 engine-hours or 500 km | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:208`, `#MACHINE_SERVICE_DISTANCE_KM:515`, `#machineHoursUntilService:213` |
| source-verified: maintenance = 2% of value + 12,000¢ | `engine/machinery.ts#machineMaintenanceCostCents:223` |
| source-verified: hazard `min(.25, .01+.15×((100−c)/100)×min(1,h/10))`, combined cap .6 | `engine/machinery.ts#breakdownHazard:266`; `engine/machinery-system.ts` |
| source-verified: breakdown sets out-of-service 2 days (5 if <20), pauses bound orders | `engine/machinery-system.ts:508-514`; `schedule_maintenance` alerts |

## Full implementation trace

**Public tool/action.** `schedule_maintenance`, `get_machinery_status`, work-order tools.

**Registration/availability.** Service due is derived from persisted hours/km; alerts name `schedule_maintenance`.

**Handler → engine mutation.** `machineHoursUntilService` compares hours/km against the 100 h / 500 km thresholds; `machineMaintenanceCostCents` charges 2% of the stable value basis plus 12,000¢. `breakdownHazard` computes the condition/hours probability capped at 0.25; the Night roll adds neglect/cold uplift under a 0.6 combined cap. A breakdown sets readiness in 2 days (5 if condition <20) and pauses bound work orders.

**Scheduler/Night.** `runScheduledMaintenance` and the Night failure roll are invoked inside `createMachinerySystem` (`machinery-system.ts:520-522`).

**Persisted state/invariants.** Hours, km, condition, out-of-service stamp and readiness day persist.

**Observation/alert.** Grounded/breakdown notices name `repair_machine` or `schedule_maintenance`.

**Ledger/NAV/settlement.** Maintenance cash posts from state-derived cost; no free service.

## Conclusion

Wear, service and breakdown clock are live and actionable. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
