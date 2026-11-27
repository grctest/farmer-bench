# Stage 8 — Evidence and settlement (verdict)

Final determination for "multi-enterprise work prioritized without starvation".

## Evidence standard applied

**No fixed-seed probe was run**: `bun` is unavailable in this shell, so no observed per-enterprise dispatch counts are claimed. Findings are source-verified by helper definition and live-caller chain.

## What works

- Observation exposes `priority`, `enterpriseId`, `status` per work order (`observe.ts#WorkOrderObservation:1170-1190`).
- `sortWorkOrders` is the comparator used by `runScheduler` (`scheduler/index.ts:666`) and round-robins enterprises inside each priority bucket (`work-orders.ts:1248-1275`).
- `preemptForHigherPriority` is live at `scheduler/index.ts:1132`, requeues displaced work as `stale` rather than cancelling it, and the loop retries dispatch (`:1138-1159`).
- `selectNextQueuedOrder` is live at `scheduler/index.ts:1064` and rotates by wait age within the head's enterprise (`work-orders.ts:1409-1415`).
- Chosen orders are settled through scheduler effects (fuel/wear/crop gates); the system is in the canonical tick set (`systems.ts:173-184`).

## What does not work

1. No cross-priority aging — a fed higher-priority class can starve lower-priority enterprises indefinitely (F1).
2. Preemption is machine-bound, so crew-slot contention does not trigger it (F2).
3. Enterprise identity falls back to `fieldId`, so fairness units may not match the agent's enterprise concept (F3).

## Overall verdict

**The narrow systems lens partly fails.** Arbitration is live, deterministic, and fair within a priority class, but the "without starvation" claim is stronger than the implementation for undated low-priority work.
