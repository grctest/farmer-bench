# Stage 3 — Hand-off

## Scope

Does `useTransplantBatch` consume one plug batch once and set the field population from the persisted factor?

## What works

- With a planter attached (`configure_machine` on `row_crop_tractor_150` with `planter_8row`), `plant_transplants` creates a bound/active planting order and calls `useTransplantBatch`. `probe-handoff.seed1.out` records:
  - `plantCode: OK`, `workOrderStatus: active`, `seedSource: transplant_batch`;
  - batch count drops from `1` to `0` (consumed exactly once);
  - a second call with the same `batchId` is refused with canonical `NOT_FOUND`/`UNKNOWN_ID`;
  - the order's effect data receives `transplantHealthFactor: 0.9`, `transplantBonusPct: 0.01`, `populationFactor: 0.004761904761904762`, and `transplantBatchSnapshot`;
  - for the zoned opening field F-001 the one-shot field markers are cleared and the factors travel in the order's `effectData` (whole-field orders keep `field.transplantHealthPct`/`transplantBonusPct`).
- `useTransplantBatch` rejects unready (`TRANSPLANT_NOT_READY`) and expired (`TRANSPLANT_EXPIRED`) batches and refuses occupied fields (`FIELD_OCCUPIED`). The batch snapshot is retained on the order and `restoreTransplantBatchAfterAbandonedPlanting` restores a cancelled order's batch.
- `raise_transplants` charges real cash (dry bean `8` cents/cell → `160,000` cents for 20,000 cells) and applies the crop-specific readiness window (dry bean 21/10 days).

## What is broken or missing

- **Queued hand-off loses the batch and the chill factor.** On the opening fleet no planter is attached to a tractor. `plant_transplants` then returns `PLANTING_NOT_BOUND` with `workOrderStatus: queued`, `queuedReason: phase_capacity`, and `enablingTool: activate_work_order`. The batch is **not** consumed and no field markers are stamped (probe: batch count stays `1`). This happens because `plant_transplants` only calls `useTransplantBatch` after `workOrderStatus` is `active`/`reserved`.
- **`activate_work_order` cannot repair the queued order.** Calling it with `machineId` and `operatorId` returns `OK` with `{ alreadyScheduled: true }` and leaves the order `queued`; doing so again after `configure_machine` has attached the planter still returns `alreadyScheduled: true` and remains `queued`. Re-calling `plant_transplants` returns `FIELD_CROP_WORK_PENDING`. The reason is `activateOperationWorkOrder`'s queued-status early return (`src/farmbench/tools/registry-work-order-activation.ts`), while the default fleet has no planter attachment to satisfy `bindRunnableCropWorkOrder`'s generic loop.
- **The queued order carries no transplant linkage.** If the scheduler later binds the queued order, the order's effect data has no `transplantHealthPct`/`transplantBonusPct` field markers (they were never written), so even after the settlement blockers are fixed it would plant without the chill penalty and leave the batch stranded in the nursery. This is a silent economic leak in addition to the immediate stuck state.
- **No zone scope and no replant path.** `plant_transplants` has no zone parameter; `plant_transplants`'s schema only requires `batchId` (not `fieldId`). `useTransplantBatch` rejects any `field.cropStand`, including a `failed` stand, so a frost-failed transplant cannot be replanted with a remaining batch.
- **Batch size is not economically usable on the opening field.** `MAX_TRANSPLANT_CELLS` is `20,000`; a 40-acre dry-bean field needs `4,200,000` cells for a full stand (105,000 seeds/acre × 40), so the maximum batch is 0.48% of target. Even a single 20-acre pumpkin zone needs 105,000 cells (max batch is 19% of the 0.2 zone floor). Full-stand nursery cost ranges from $25,200 (pumpkin) to $336,000 (dry bean), which dwarfs the crop's potential value.

## Evidence

- `probes/probe-handoff.seed1.out`: active-order batchCount `0`, second call `NOT_FOUND`, `order.transplantHealthFactor: 0.9`, `order.transplantBonusPct: 0.01`, `order.populationFactor: 0.0047619`; no-planter path: `PLANTING_NOT_BOUND`, batchCount `1`, `activate_work_order` `OK/alreadyScheduled`, retry `FIELD_CROP_WORK_PENDING`.
- `probes/probe-settlement-blocker.seed1.out`: both settlement throws (see [04-stage-consequence.md](04-stage-consequence.md)).
- Source: `src/farmbench/engine/transplants.ts` (`useTransplantBatch`, `MAX_TRANSPLANT_CELLS`, `TRANSPLANT_CROPS`), `src/farmbench/tools/registry/crop-animal-expansion.ts` (`plant_transplants`), `src/farmbench/tools/registry-work-order-planting.ts` (`seedPopulationOutcome`, `createPlantingWorkOrder`, `createZonedPlantingWorkOrder`), `src/farmbench/tools/registry-work-order-zones.ts` (`bindRunnableCropWorkOrder`), `src/farmbench/tools/registry-work-order-activation.ts` (`activateOperationWorkOrder`).

## Fixes

1. In `plant_transplants`, consume/mark the batch when the planting order is created (or store the snapshot and apply the factor at completion if not already applied), so a queued order cannot complete un-chilled or leave the batch stranded.
2. In `activateOperationWorkOrder`, do not treat a `queued` order as already scheduled when the caller explicitly asks to activate; promote it through the binding path. In `bindRunnableCropWorkOrder`, add a `plant` special case that attaches a free planter to a suitable tractor (or returns `configure_machine`).
3. Return the actual cause (`configure_machine`) when the fleet lacks an attached planter instead of `phase_capacity`/`activate_work_order`.
4. Raise `MAX_TRANSPLANT_CELLS` or scale the batch by destination acres, and align the transplant unit with plants/acre so the establishment bonus is reachable on normal fields. Add a small-field/zone-scoped hand-off path.
5. Add `fieldId` to the `plant_transplants` required schema; accept `replant`/failed stands; carry a zone id for zone-scoped batches.
