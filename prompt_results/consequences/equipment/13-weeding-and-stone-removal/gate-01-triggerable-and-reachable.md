# Gate 01 — Triggerable and reachable

Skipped, delayed, mistimed, wet/frozen and breakdown cases are reachable through public
work-order, scouting, maintenance and Night paths, except an explicit wet/frozen refusal
for stone picking.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Field work orders with `stone_pick`/`weed` operations; calibration, repair, lay-up, scouting tools | `src/farmbench/engine/scheduler/work-orders.ts#stone_pick`, `src/farmbench/tools/registry/machinery-logistics.ts#calibrate_equipment`, `src/farmbench/tools/registry/machinery-repair.ts#repair_machine`, `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` |
| Registration/availability predicate | Scheduler validates operation and assigns `machine_operator` skill for `stone_pick` | `src/farmbench/engine/scheduler/index.ts#stone_pick` |
| Handler | Single dispatch choke point with idempotency key | `src/farmbench/runner/dispatcher.ts#invokeTool` (per `lat.md/navigation.md`) — committed-artifact |
| Engine mutation | Timing decision and seedbank/stone writers on completion | `src/farmbench/engine/application-constraints.ts#weedPassTimingOutcome`, `src/farmbench/engine/scheduler/zone-commit.ts#stone_pick` |
| Scheduler/Night caller | Completion appliers run on schedule; Night seedbank advance | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Persisted state | Catalog ids `stone_picker` (2.4 m, 3 ac/h, 1,500,000c), `mechanical_weeder` (6.1 m, 900,000c), `row_hoe` (6.1 m, 400,000c); T1 tractor mount, 75 hp, 0-day lead | `src/farmbench/catalog/data/equipment.json#stone_picker` (committed-artifact) |
| Observation/alert | Weed alerts, calibration/cultivator-depth and service notices | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`, `src/farmbench/engine/observe-alerts.ts#CULTIVATOR_DEPTH_UNCALIBRATED` |
| Recovery action | Re-pass, treatment charge, calibration, repair, replacement | `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Buyer/disposal gate | Downgraded lots and implement resale reachable after damage | `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Single-post ledger and NAV scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |
| Wet/frozen stone-gate | MISSING — explicit wet/frozen refusal for `stone_pick` not located (weed timing gate exists) | MISSING |

Verdict: Partially functional
Evidence class: source-verified
