# Stage 9 - Engine hours, service intervals and condition

Stage verdict: **Fully functional** technically.

Every operating tick accrues engine hours and wear, the 100 h service interval is a binding gate, condition bands decay with use, condition below 40 grounds the machine, and the observation publishes hours-to-service and condition.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Service interval | `MACHINE_SERVICE_INTERVAL_HOURS = 100`, [[src/farmbench/engine/machinery.ts#machineHoursUntilService]] (277-290). |
| Binding gate | `machineServiceOverdue` -> `DUE_SERVICE` in `machineCapabilityVerdict` (machine-capability.ts:237-248). |
| Condition bands | [[src/farmbench/engine/machinery.ts#machineWorkRateFactor]] (427-434): 0 below 40, ramp 40-70, 1 above 70; `GROUNDED_CONDITION = 40` (689). |
| Wear / hours | The machinery system accrues wear and engine hours per operating tick (machinery-system.ts:380-470). |
| Service cost / downtime | `machineMaintenanceCostCents` (292-298); repair/shop paths price and set `outOfService`/`readyTick` (shop.ts). |
| Observable | `get_machinery_status` publishes condition, engine hours, hours-to-service and readiness (observe-views.ts machinery section). |

## Findings

None.
