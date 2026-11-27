# Stage 4 — Shared labor and scheduling (mixed flower + oilseed sunflower)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `runScheduler`, `createLaborSystem`, and normal work orders for both blocks; capacity contention, queueing, and that a cut-flower work order cannot silently be bound as a grain harvest or vice versa.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries:172`; `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269` | source-verified | Work orders registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `operation`/`worker_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Operation enum validated. |
| Handler | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269` | source-verified | Binds qualified resource or queues. |
| Engine mutation | `src/farmbench/engine/labor-system.ts#createLaborSystem:719`, `#dailyLaborCycle:134`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`; `src/farmbench/engine/worker-performance.ts#performanceScore:52` | source-verified | Shared capacity and performance live. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Orders and Night run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Capacity bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Queue/deadline visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Labor posts cash. |

## Positive path

Shared labor is real: `createLaborSystem:719` and `dailyLaborCycle:134` enforce one capacity pool, `bindRunnableCropWorkOrder:269` binds a qualified worker or queues with an activation path, `runScheduler:599` activates orders, and `performanceScore:52` tracks workers. Sunflower work orders contend with other crops through the same pool.

## Negative / guard path

There is no cut-flower work order to bind, so the "cannot silently bind a flower cut as a grain harvest" test is vacuous: no flower operation exists in the registry (`TOOL_REGISTRY:578`) or fallback key table (`TOOL_ARG_KEYS_BY_NAME:226`), and `applyCropWorkOrderCompletion:2394` has only generic harvest settlement. A shared labor path that cannot name the cut is evidence of absence, not proof of distinct binding.

## Findings

- **MS-05 (High):** add a flower-cut operation with a distinct work-order kind at `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269` and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`; see [findings-and-fixes.md](findings-and-fixes.md).
