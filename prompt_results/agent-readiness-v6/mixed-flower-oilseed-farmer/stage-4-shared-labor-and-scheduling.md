# Stage 4 — Shared labor and scheduling (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Both blocks draw from one labor pool; work orders bind by operation and cannot silently cross enterprises.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| labor system / capacity | `engine/labor-system.ts#createLaborSystem`/`dailyLaborCycle` | source-verified | supported |
| scheduler + carry-over | `engine/scheduler/index.ts#runScheduler` | source-verified | supported |
| completion mutation | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `crop-completion-harvest.ts` | source-verified | supported |
| qualified binding | `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `workerSkillFactor` | source-verified | supported |
| performance | `engine/worker-performance.ts#performanceScore` | source-verified | supported |

**Trace:** work orders for both blocks queue against shared capacity; scheduler binds qualified resources and completes through the matching handler; flower cuts post inline labour via `crop-completion.ts:1359-1399`, oilseed harvest uses the grain path. Operation/kind checks prevent a flower cut being bound as a grain harvest.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `varietiesForCrop`, `FL-${order.id}` lot prefix, `L-${order.id}`, `flower_cull`, `oil_crush`, `isFlowerLot`. Historical stage analysis above is retained.
