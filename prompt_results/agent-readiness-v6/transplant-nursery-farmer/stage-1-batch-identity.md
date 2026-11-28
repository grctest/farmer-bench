# Stage 1 — Batch identity

**Verdict:** Partially functional. Bounded batches with cell caps and unique-in-window ids are created, but the id scheme can be reused after a batch is consumed, and the nursery prerequisite has no enabling tool (F102-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Crop catalog / caps | `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS` (daysToReady, windowDays, costPerCellCents, establishmentBonusPct) | source-verified | pass |
| Batch creation | `transplants.ts#raiseTransplants:150-194` (cash/cell check, persisted batch) | source-verified | pass |
| Id construction | `transplants.ts:160` — `TRANS-${yearIndex}-${batches(state).length + 1}` | source-verified | **F102-03** |
| Nursery prerequisite | `transplants.ts#raiseTransplants` returns `TRANSPLANT_REQUIRES_NURSERY` with no enabling tool | source-verified | **F102-03** |

## Complete trace

- **Exposed:** `raise_transplants`/`plant_transplants` registered via `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; no shadow found.
- **Reachable:** requires a greenhouse/nursery seam, eligible crop, field and cash for cells.
- **Executed:** `raiseTransplants` posts a ledger cost, persists the batch and derives ready/expiry absolute days.
- **Effective:** batch identity and cell count are persisted; capacity is bounded by catalog/cell checks.
- **Observable/recoverable:** `transplantAlerts` discloses readiness/expiry; `TRANSPLANT_REQUIRES_NURSERY` gives no named next tool (F102-03).
- **Settled/durable:** cost posts once; batches survive ticks; id reuse after consumption is possible because the counter is `batches.length + 1` (F102-03).
- **Repeatable/economical:** repeat raising works; forged id cannot mint capacity (length-based), but a consumed id can be reissued.
- **Finding link:** F102-03.
