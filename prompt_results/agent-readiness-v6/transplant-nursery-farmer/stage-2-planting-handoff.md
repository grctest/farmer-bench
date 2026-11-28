# Stage 2 — Planting hand-off

**Verdict:** Fully functional. `useTransplantBatch` consumes a real batch into a real planting work order that binds resources or queues without substituting direct seed.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Batch consumption | `src/farmbench/engine/transplants.ts#useTransplantBatch:206-258` (validates id/field/window, removes batch, banks bonus) | source-verified | pass |
| Real work order | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified | pass |
| Failed-stand guard | `registry-work-order-planting.ts:593-596` now includes `replantRecommended` as a failed stand (recent change) | source-verified | pass (recent fix) |

## Complete trace

- **Exposed:** `plant_transplants` is a public action; the work-order tool is registered once.
- **Reachable:** batch must be ready, not expired, on the right field; field must be unoccupied.
- **Executed:** handler → `useTransplantBatch` → `createPlantingWorkOrder`; the batch is removed only on success; resources are bound or queued.
- **Effective:** field receives `transplantBonusPct`; no direct-seed substitution occurs.
- **Observable/recoverable:** `TRANSPLANT_NOT_READY`/`TRANSPLANT_EXPIRED`/`UNKNOWN_ID` are specific and non-destructive.
- **Settled/durable:** batch removal and field stamp persist; invariants bound field state.
- **Repeatable/economical:** hand-off works for a second batch; the economic limitation is the weather bonus only (F102-01).
- No open finding in this stage.
