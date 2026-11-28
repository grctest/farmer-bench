# Stage 6 — Wear, service and breakdown — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: service 100 h / 500 km, maintenance 2%+12,000¢ | `engine/machinery.ts:208,515,213,223` |
| source-verified: hazard .25 cap, Night combined .6 cap | `engine/machinery.ts#breakdownHazard:266`; `engine/machinery-system.ts` |
| source-verified: out-of-service 2/5 days, paused orders | `engine/machinery-system.ts:508-514` |

## Trace

`machineHoursUntilService` reads persisted hours/km; `machineMaintenanceCostCents` charges 2% of the stable basis plus 12,000¢. `breakdownHazard` uses the condition/hours formula capped at 0.25, with Night neglect/cold uplift capped at 0.6. A breakdown sets readiness in 2 days (5 if condition <20) and pauses bound orders; `schedule_maintenance` is the recovery — especially costly with the 21-day replacement lead. Evidence class: **source-verified**; no dispatcher probe.
