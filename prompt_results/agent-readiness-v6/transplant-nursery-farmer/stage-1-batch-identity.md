# Stage 1 — Batch identity

**Verdict:** Partially functional. Bounded batches with cell caps and unique-in-window ids are created, but the id scheme can be reused after a batch is consumed, and the nursery prerequisite has no enabling tool (F102-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Crop catalog / caps | `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`, `MAX_TRANSPLANT_BATCHES` 12, `MAX_TRANSPLANT_CELLS` 20,000 | source-verified | pass |
| Batch creation | `transplants.ts#raiseTransplants` (cash/cell check, persisted batch) | source-verified | pass |
| Id construction | `transplants.ts:160` — `TRANS-${yearIndex}-${batches(state).length + 1}` | source-verified | **F102-03** |
| Nursery prerequisite | `raiseTransplants` returns `TRANSPLANT_REQUIRES_NURSERY` with no enabling tool | source-verified | **F102-03** |

## Complete trace

- **Exposed:** `raise_transplants`/`plant_transplants` registered via `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; no shadow.
- **Reachable:** requires greenhouse/nursery seam, eligible crop, field and cash for cells.
- **Executed:** `raiseTransplants` posts cost, persists batch, derives ready/expiry absolute days.
- **Effective:** batch identity and cell count persisted; capacity bounded by catalog/cell checks.
- **Observable/recoverable:** `transplantAlerts` discloses readiness/expiry; nursery refusal gives no named next tool (F102-03).
- **Settled/durable:** cost posts once; id reuse after consumption possible because counter is `batches.length + 1` (F102-03).
- **Repeatable/economical:** repeat raising works; forged id cannot mint capacity, but a consumed id can be reissued.
- **Finding link:** F102-03.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `createPlantingWorkOrder`, `transplantWeatherFactor`, `TransplantBatchState` (no health field), `transplantAlerts`. Historical stage analysis above is retained.
