# Stage 4 — Legal transitions

**Question:** does each documented operation move an order along a permitted edge?

## What works (source-verified)

`src/farmbench/engine/scheduler/work-orders.ts#ALLOWED` (:562–581) is the single edge table:

```
proposed  -> reserved | queued | cancelled
reserved  -> active | queued | cancelled
queued    -> reserved | active | cancelled
active    -> queued | paused_weather | paused_operator | paused_zone_blocked | complete | cancelled | failed
paused_*  -> active | cancelled | failed
complete / cancelled / failed -> []   (terminal)
```

Every transition helper calls `assertTransition` (work-orders.ts:1825) before mutating: `reserveWorkOrder` (:728), `activateWorkOrder` (:753), `queueWorkOrder` (:790), `pauseWorkOrder` (:824), `cancelWorkOrder` (:869), `failWorkOrder` (:881), `completeWorkOrder` (:1534). Live tool wiring:

- `start_work_order` → `createOperationWorkOrder` → `createWorkOrder` (`registry/scheduler.ts:342`; `registry-work-orders.ts:911`).
- `activate_work_order` → `activateOperationWorkOrder` (`registry/scheduler.ts:388`, `registry-work-order-activation.ts:132`), which activates/resumes via `reserveWorkOrder`/`activateWorkOrder`/`resumeWorkOrder` inside a `try/catch` that converts thrown errors to `VALIDATION_ERROR` (:1064–1071, :1162–1170).
- `pause_work_order` → `pauseWorkOrder` (`registry/scheduler.ts:487`); `cancel_work_order` → `cancelWorkOrder` (:533); `resume_work_order` → `resumeWorkOrder` (:1452, guarded by `isPaused` at :1338 and a qualified-operator gate at :1368).
- Scheduler tick → `reserveWorkOrder`/`activateWorkOrder` (`scheduler/index.ts:1416–1417`), `advanceWorkOrder` (:1120) → `completeWorkOrder` when coverage is complete (work-orders.ts:1182/1328), and `recordCompletedWorkOrder` on `status === 'complete'` (`scheduler/index.ts:2540`).

So the edges are real state mutations, and the terminal rows have no outgoing edge.

## What is broken / missing

**Activation via the advertised `workOrderId`/`work_order_id` alias is dead-ended (F1).** The `activate_work_order` wrapper reads `workOrderId`, `work_order_id`, `id`, `orderId` for its paused pre-check (`registry/scheduler.ts:396–401`), but then hands the **unmodified** `args` to `activateOperationWorkOrder`, whose id lookup reads only `id`, `orderId`, `order_id` (`registry-work-order-activation.ts:159–163`). The dispatcher's `normalizeToolArgKeys` maps `work_order_id → workOrderId` (`registry-types.ts:278`), not to `orderId`. Chain: tool `activate_work_order` with `{workOrderId: 'WO-…'}` → wrapper finds a paused order → `activateOperationWorkOrder` sees `id === ''` → returns `UNKNOWN_ID` (`registry-work-order-activation.ts:163`). The committed `input-schema-fallbacks.json` confirms `activate_work_order` has no `workOrderId` key while `pause_work_order`, `cancel_work_order` and `reorder_work_order` advertise it — an inconsistent lifecycle argument vocabulary. `get_work_order_resume`'s description explicitly tells the agent to "Pass workOrderId", making the mismatch reachable in normal play.

## How to fix

- Add `workOrderId` to the id lookup in `activateOperationWorkOrder` (:159): `stringArgAny(input, 'id', 'orderId', 'order_id', 'workOrderId')`.
- Register `workOrderId` in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199`) and the `activate_work_order` entry in `TOOL_ARG_KEYS_BY_NAME`, then regenerate `input-schema-fallbacks.json`.
- Add a contract check that all work-order lifecycle tools accept the same id alias set (`WORK_ORDER_ID_PROPERTIES`, `registry/scheduler.ts:121`).

**Evidence:** source-verified (work-orders.ts:562/728/753/790/824/869/881/1534/1825; registry/scheduler.ts:388/396/487/533/1338/1452; registry-work-order-activation.ts:132/159/1064/1162; registry-types.ts:278); committed-artifact (`input-schema-fallbacks.json`). No runtime probe.
