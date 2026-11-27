# Stage 6 — Wear, service and breakdown — Row-crop tractor (150 hp) (`row_crop_tractor_150`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 100 h / 500 km service clocks | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:208, #MACHINE_SERVICE_DISTANCE_KM:515, #machineServiceOverdue:603` |
| source-verified: service binds gate | `engine/scheduler/machine-capability.ts:213` |
| source-verified: service cost 2% + 12,000¢ | `engine/machinery.ts#machineMaintenanceCostCents:223` |
| source-verified: combined hazard cap 0.6 | `engine/machinery-system.ts:217` |

## Full implementation trace

**Public tool/action.** `schedule_maintenance` (`tools/registry/machinery.ts:1632`), work-order activation.

**Registration/availability.** `DUE_SERVICE` is a specific, non-destructive binding rejection with `schedule_maintenance` as the enabling tool.

**Engine mutation.** `machineServiceOverdue` checks 100 engine-hours or 500 km; `runScheduledMaintenance` (`machinery-system.ts:1724`) charges `machineMaintenanceCostCents` at Night and resets the clock. `applyMachineOdometer` (`:1460`) accumulates 10 km/h in every ruleset.

**Night/breakdown.** `breakdownHazard` × PPE + neglect + cold is capped at 0.6; a roll sets `outOfService`, `readyTick` and pauses bound orders.

**Observation.** `SERVICE_DUE`/`MAINTENANCE_DEFERRED` notices are published; insufficient cash defers without partial posting.

**Ledger/NAV.** Service charges the published quote once through the ledger; deferral posts nothing.

## Conclusion

Both service clocks are live and breakdown pauses capacity with an actionable recovery. Fully functional; see doc-drift finding F-EQ-02.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
