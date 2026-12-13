# Stage 3 - Hand-off

Does `useTransplantBatch` consume one plug batch once and set the field population from
the persisted factor?

**Verdict: YES for the engine path, with an indirect duplicate guard.**

## Consumption

`src/farmbench/engine/transplants.ts#useTransplantBatch` (lines 354-429):

- rejects `UNKNOWN_ID`, `TRANSPLANT_NOT_READY` (before `readyDay`), `TRANSPLANT_EXPIRED`
  (after `readyThroughDay`), `UNKNOWN_FIELD`, `FIELD_OCCUPIED` (standing crop or energy
  use) and `UNKNOWN_CROP`;
- computes the weather and health factors, then removes the batch from
  `extendedSystems.transplants.batches` by id (line 424), so a second call with the same id
  returns `UNKNOWN_ID`;
- persists `transplantBonusPct` and `transplantHealthPct` on the field.

The `plant_transplants` tool (`src/farmbench/tools/registry/crop-animal-expansion.ts`,
lines 902-1031) first creates the planting work order, refuses `PLANTING_NOT_BOUND` when
the order is queued or not active/reserved, and only then calls `useTransplantBatch`. If the
hand-off fails, the original state is returned, so the order is not persisted.

## Population

- Whole-field: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` folds
  `field.transplantHealthPct` into `planterPopulationFactor` (lines 920-932) and passes it
  to `createCropStand` as `populationFactor` (line 1116), which stamps
  `emergedPlantsPerAcre = targetPlantsPerAcre * populationFactor`
  (`src/farmbench/engine/phenology.ts#createCropStand`, lines 412-419).
- Zoned: `plant_transplants` writes `transplantHealthFactor` and `transplantBonusPct` into
  the order `effectData` and clears the field markers (lines 985-1015);
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` applies
  `populationFactor * transplantHealthFactor` (lines 826-838).

## Restoration

If an order is cancelled or fails before any stand is planted,
`src/farmbench/engine/transplants.ts#restoreTransplantBatchAfterAbandonedPlanting` restores
the snapshot and clears the field markers (lines 118-163). Partial zoned completion keeps
the batch because planted zones cannot be undone (documented in
`lat.md/crops.md#Greenhouse climate and IPM`).

## Gap

The engine has no direct "batch already bound" guard: between order binding and settlement
there is no crop stand, so a second hand-off on the same field could consume a second batch
(the bonus uses `Math.max`, so nothing is minted, but the batch is wasted). The pending
plant order check in `createZonedPlantingWorkOrder`
(`src/farmbench/tools/registry-work-order-planting.ts`, lines 1923-1934) makes this
indirect. This is TCE-06.

## References

- `lat.md/crops.md#Tillage strategy and field plans` (batch consumed only after a
  planting order binds; cancellation restores).
- `lat.md/crops.md#Greenhouse climate and IPM` (zoned settlement keeps the batch).
