# Stage 3 — Transplants

Tools: `raise_transplants`, `plant_transplants`, normal `plant_field`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | planting work-order tools; `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts:577`) |
| Reachable | PASS | Batch/cell prerequisites |
| Executed | PASS (source) | `raiseTransplants` (`engine/transplants.ts:223`), `useTransplantBatch` (`:354`) |
| Effective | PASS | Batch bonus reaches `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:1663`) |
| Observable | PASS | `transplantAlerts` (GRH-05) |
| Settled/durable | PASS | One-time batch consumption |
| Repeatable/economical | PARTIAL | Bonus magnitude unproven |

## Trace
- Tool/schema: crop, cells, batch id.
- Registration/availability: planting work-order registry.
- Handler: `raiseTransplants`, `plant_transplants` → `createPlantingWorkOrder`.
- Engine mutation: batch creation; `useTransplantBatch` consumes once.
- Scheduler/Night caller: work-order completion `applyCropWorkOrderCompletion`.
- Persisted state/invariants: batch ids, integer cells, expiry.
- Observation/alert: transplant alerts name enabling tool.
- Ledger/NAV: transplant cost.
- Evidence class: source-verified.
