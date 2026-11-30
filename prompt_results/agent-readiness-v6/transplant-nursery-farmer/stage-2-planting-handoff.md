# Stage 2 — Planting hand-off

**Verdict:** Fully functional. `useTransplantBatch` consumes a real batch into a real planting work order that binds resources or queues without substituting direct seed.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Batch consumption | `src/farmbench/engine/transplants.ts#useTransplantBatch:206` (validates id/field/window, removes batch, banks bonus) | source-verified | pass |
| Real work order | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified | pass |
| Failed-stand guard | `registry-work-order-planting.ts:593-596` includes `replantRecommended` as failed stand (recent change) | source-verified | pass (recent fix) |

## Complete trace

- **Exposed / reachable:** `plant_transplants` public; work-order tool registered once; batch must be ready, unexpired, on right field, field unoccupied.
- **Executed:** handler → `useTransplantBatch` → `createPlantingWorkOrder`; batch removed only on success; resources bound or queued.
- **Effective:** field receives `transplantBonusPct`; no direct-seed substitution.
- **Observable/recoverable:** `TRANSPLANT_NOT_READY`/`TRANSPLANT_EXPIRED`/`UNKNOWN_ID` specific and non-destructive.
- **Settled/durable / repeatable:** batch removal and field stamp persist; second batch works.
- **Economic limitation:** weather bonus only (F102-01).
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `createPlantingWorkOrder`, `transplantWeatherFactor`, `TransplantBatchState` (no health field), `transplantAlerts`. Historical stage analysis above is retained.
