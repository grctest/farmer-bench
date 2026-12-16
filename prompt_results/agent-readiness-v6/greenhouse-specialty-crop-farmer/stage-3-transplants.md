# Stage 3 - Transplants

Goal: raise/plant transplants and normal planting; crop compatibility, batch dating/expiry, cell/capacity limits, one-time consumption, establishment bonus and work-order activation.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `raise_transplants`, `plant_transplants` in `cropAnimalExpansionToolEntries` (orders 153-154) | committed-artifact |
| Reachable | pass | `TRANSPLANT_CROPS` gates crop ids; batches bounded by cells/capacity | committed-artifact |
| Executed | pass | a bound order retains a batch snapshot and record-cap slot until settlement; cancellation before planting restores the same batch | committed-artifact |
| Effective | pass | cell count is compared with target plant population, so an undersized batch reduces establishment rather than being misread as seed mass; no second seed lot charged | committed-artifact |
| Observable / recoverable | pass | `transplantAlerts` readiness/expiry with enabling tool; expired batches pruned while the persisted sequence prevents id reuse | committed-artifact |
| Settled / durable | pass | one-time consumption only after a planting order binds | committed-artifact |

## Trace

- Tools: `raise_transplants`, `plant_transplants`, `plant_field`.
- Owner symbols: `src/farmbench/engine/transplants.ts#raiseTransplants`, `#useTransplantBatch`, `#advanceTransplantNight`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`.
- Night caller: nursery advance.
- Invariants: batch ids unique, bounded record cap.
- Ledger/NAV: seed/plug cost, batch asset.

## Findings

None confirmed in this pass (the prior "no health field / bonus-only" items are resolved per the prompt).
