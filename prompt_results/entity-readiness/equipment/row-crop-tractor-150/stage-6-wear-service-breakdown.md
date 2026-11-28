# Stage 6 — Wear, service and breakdown — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: service 100 h / 500 km, maintenance 2%+12,000¢ | `engine/machinery.ts:208,515,213,223` |
| source-verified: hazard cap .25, Night combined cap .6 | `engine/machinery.ts#breakdownHazard:266`; `engine/machinery-system.ts` |
| source-verified: out-of-service 2 days (5 if <20), paused orders | `engine/machinery-system.ts:508-514` |

## Trace

`machineHoursUntilService` reads persisted hours/km against 100 h / 500 km; `machineMaintenanceCostCents` charges 2% of the stable value basis plus 12,000¢. `breakdownHazard` is the condition/hours formula capped at 0.25; the Night roll adds neglect/cold uplift under a 0.6 cap. A breakdown sets readiness in 2 days (5 if condition <20) and pauses bound work orders; `schedule_maintenance` is the actionable recovery. Evidence class: **source-verified**; no dispatcher probe.
