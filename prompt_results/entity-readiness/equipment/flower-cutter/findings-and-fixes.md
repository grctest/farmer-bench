# Findings and fixes - flower cutter

Fresh source audit. Ids are this run's. Severity per the prompt rubric. The
prompt's opening premise "no flower_cutter entry exists" is stale: the catalog
entry exists (stage 1), and the remaining defects are below.

## FC-H1 - High - `cut_flowers` is an advertised work-order operation with no crop-scope gate and no settlement

- Evidence: `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`
  includes `cut_flowers` (line 93) and
  `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` maps it to
  `flower_cutter` (line 267), and
  `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` prices cut
  flowers. But `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  has no `cut_flowers` branch (it returns the state) and
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  treats only mow/rake/terminate/harvest as crop-scoped, so a `cut_flowers`
  order on any crop completes with no lot, grade, labour or crop-scope refusal.
- Impact: an agent that follows the published operation list books a cut that
  silently does nothing (or wastes machine hours), and the flower-cutting
  specialty is attached to that dead operation.
- Fix: route `cut_flowers` through the flower harvest settlement in
  `crop-completion.ts` (same cooler, labour and lot path) or remove it from
  `WORK_ORDER_OPERATIONS`/`SPECIALTY_FOR_OPERATION` and map flower cutting to
  `harvest`; add it to `cropScopedOperation`.
- Regression (positive): a `cut_flowers` order on a bloom-window `cut_flowers`
  stand books a bunch lot and a cut-labour posting.
- Regression (negative): the same order on corn is refused with
  `CROP_SCOPE_MISMATCH` and no lot is created.

## FC-M1 - Medium - Cooler capacity is advisory; a cut can exceed bunch capacity

- Evidence: `src/farmbench/engine/crop-completion.ts` uses
  `flowerCoolingGate` (existence/serviceability) at line 1442, while
  `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` is
  consumed only by `src/farmbench/engine/observe-alerts.ts` (line 2469).
- Impact: harvest accepts bunches beyond the cooler's remaining capacity; the
  capacity warning never blocks.
- Fix: call `flowerCoolerCapacityGate(state, bunches)` before booking the lot in
  `crop-completion.ts` and queue with `COOLER_FULL` and the selling/expanding
  enabling tool.
- Regression (positive): a cut within remaining capacity books normally.
- Regression (negative): a cut above remaining capacity queues with
  `COOLER_FULL`, stand intact, no lot.

## FC-M2 - Medium - The settled flower operation requires the generic machine-operator specialty

- Evidence: the real cut settles on `harvest` (`applyCropWorkOrderCompletion`),
  and `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION.harvest = 'machine_operator'`;
  `flower_cutter` is mapped only to the unsettled `cut_flowers` operation
  (`src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`).
- Impact: a crew without the flower-cutting specialty can perform the cut, and
  a flower-cutting specialist gets no qualification credit for it.
- Fix: resolve specialty per operation *and crop* (harvest of a flower crop ->
  `flower_cutter`), or route the settled cut through `cut_flowers`.
- Regression (positive): a flower harvest with a `flower_cutter` specialist is
  accepted and posts labour.
- Regression (negative): a flower harvest with no flower-qualified hand is
  refused with `train_worker`/`hire_worker` guidance.

## FC-L1 - Low - A mower-kind cutter is stamped with combine calibration at purchase

- Evidence: `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays`
  maps capability `harvest` to kind `combine` regardless of `machine.kind`;
  `flower_cutter` has `kind: mower` and `capabilities: [harvest, cut_flowers]`.
- Impact: `calibrationDays.combine` is stamped on a mower, so the combine
  calibration interval/consequence applies instead of the mower one.
- Fix: derive the calibration kind from the catalog `kind` (mower -> mower)
  before the capability fallback.
- Regression (positive): a flower cutter is stamped `calibrationDays.mower`.
- Regression (negative): a combine is still stamped `calibrationDays.combine`.
