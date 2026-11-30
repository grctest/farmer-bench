# Gate 01 — Triggerable and reachable

Public work-order, scouting, maintenance and Night paths reach every skipped, delayed, mistimed, wet/frozen and breakdown case for all three implements.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Catalog ids | stone_picker/mechanical_weeder/row_hoe entries | src/farmbench/catalog/data/equipment.json#stone_picker |
| Operations | stone_pick + weed tractor-mount ops | src/farmbench/engine/scheduler/work-orders.ts#stone_pick |
| Timing outcome | Wrong-stage gate reachable | src/farmbench/engine/application-constraints.ts#weedPassTimingOutcome |
| Tool decision | Implement selector | src/farmbench/engine/application-constraints.ts#weedToolDecision |
| Breakdown hazard | Condition/hour cold-start hazards | src/farmbench/engine/machinery.ts#breakdownHazard |
| Grounding | Stops order at condition 40 | src/farmbench/engine/machinery.ts#machineGrounded |
| Cold start | Freeze-risk gate | src/farmbench/engine/machinery.ts#coldStartFailureRisk |
| Lay-up | Winter lay-up path | src/farmbench/engine/machinery-system.ts#applyMachineLayUp |
| Night advance | Seedbank Night writer | src/farmbench/engine/soil.ts#advanceWeedSeedbank |
| Calibration | Overdue calibration gate | src/farmbench/engine/calibration.ts#calibrationOverdue |

Verdict: Pass — all omission and timing cases reach a public or Night path.

Evidence class: source-verified
