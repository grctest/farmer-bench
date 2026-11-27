# Stage 7 — Tool wiring

`settle_elevator` is registered, routed and caller-price-safe; the committed baseline proves it returns `OK`. The operational seam is the haul work order: the lot must reach `storageStructureId:'elevator'` via `haul_load` → activation before settlement, and an early call gets `NOT_AT_ELEVATOR` with a reason but no `enablingTool`.

## What works

- `settle_elevator` is registered once in `logisticsToolEntries` (`tools/registry/logistics.ts:800-1431`, order 54, phase `M/A/E`) and assembled into the registry (`tools/registry.ts`). [[lat.md/tool-domains#Tool domains#Registry groups]]
- Caller price/basis/premium are never used on the lot path (`:880-887`) and are echoed in `ignoredArgs` (`:1307-1311`); the engine price comes from `rankHaulDestinations`/`destinationRealizedPriceCents` (`:863-888`).
- Liens block the sale with `SALE_REQUIRES_LIEN_RELEASE` and `enablingTool:'release_lien'` (`:830-839`); `NOT_AT_ELEVATOR` requires haul first (`:841-851`).
- `haul_load` requires a same-day delivery booking and creates a work order (`logistics.ts:521` description); `applyHaulWorkOrder` moves the lot into buyer storage (`engine/crop-haul.ts:62-91`) via crop-work-order completion. [[lat.md/tool-domains#Tool domains#Work-order tools]]

## What is broken or missing for an AI agent

- The `NOT_AT_ELEVATOR` result names `haul_load` in prose but carries no `enablingTool` field (`:845-849`), unlike the lien rejection. (F-05)
- The haul work order must be activated after booking; an agent that books but does not activate stalls, and observation does not alert on a proposed/queued haul order with an `activate_work_order` hint. (F-05)
- `schedule_haul_booking` is advertised in the fallback schema with no registered `.ts` tool; an agent calling it gets no handler. (F-06)

## How to fix

1. Add `enablingTool:'haul_load'` (and `activate_work_order` when an order is queued) to `NOT_AT_ELEVATOR`.
2. Add a work-order observation alert while a haul order is proposed/queued.
3. Register `schedule_haul_booking` as an alias of `schedule_delivery` or remove its fallback entry.

## Evidence

`logistics.ts:800-851,863-888,1307-1311,521`; `crop-haul.ts:62-91`; `tools/input-schema-fallbacks.json`; `docs/reference/scripted-year-baseline.json:125-143`. Probe unavailable (EIO); registration and codes are source-verified plus committed artifact.
