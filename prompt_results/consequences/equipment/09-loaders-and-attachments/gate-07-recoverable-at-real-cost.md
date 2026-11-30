# Gate 7 — Recoverable at real cost (loaders/attachments)

Reconfigure, refuel/service, repair with parts, construct rework, inspect/repair assets, drain and cleanup are reachable, bounded and charged once; recovery never erases history or mints value.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `configure_machine` (re-bind correct attachment); `schedule_maintenance`; `repair_machine`; `manage_shop` (parts); `repair_tile`; inspect/repair infrastructure tools | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Registration/availability predicate | Repair gated on parts stock and downtime; grounded machines gate rebinding until repaired | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays`, `#machineGrounded` |
| Handler | Shop jobs `orderParts` -> `openRepairJob` -> `completeRepairJob`; rework posts a fresh construct effect with a new stamp | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob` |
| Engine mutation | `repairMachine` restores bounded condition; `runScheduledMaintenance` clears overdue; `applyMachineLayUp` winters hydraulics/fuel; asset rework restores condition without erasing stamps | `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `#applyMachineLayUp` |
| Scheduler/Night caller | Downtime days pause the order queue; repair completion re-enables binding once | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Persisted state | Post-repair condition, retained history/stamps, parts inventory, downtime counters | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Observation/alert | Repair quotes disclose parts delay, downtime and cost before commitment | `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Recovery action | This gate's subject: reconfigure/refuel/service/repair/rework/inspect/drain, each idempotent per stamp | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` |
| Buyer/disposal gate | Post-repair quotes read restored condition plus retained history (no compounding) | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Parts, labor, fuel and downtime post once in integer cents; duplicate completion is stamp-guarded | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` (idempotency stamps) |

MISSING — recovery for misuse/fire/spill/contamination consequences (no damage writer means no recovery writer is reachable). Recorded as F-L2..F-L4.

Verdict: **Partially functional**

Evidence class: source-verified
