# Stage 2 — Qualification for a flower cut

**Status: Not functional** (source-verified only).

The `flower_cutter` specialty is never required by any work-order operation. A
flower cut is booked as `operation: 'harvest'`, which `SPECIALTY_FOR_OPERATION`
maps to `machine_operator`, so the live scheduler refuses a `flower_cutter` and
admits a `machine_operator`. The per-cut labour posting does not check specialty
at all, and `workerSkillFactor` never reaches the bunch value.

## Evidence matrix

| Requirement | Symbol | Current behaviour | Evidence |
|---|---|---|---|
| Operation vocabulary contains a cut operation | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | No `cut_flowers` entry (list: till, plant, fertilize, spray, weed, terminate_cover, irrigate_run, harvest, …). | source-verified |
| Specialty mapping exists for the cut | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | No `cut_flowers` key. `harvest: 'machine_operator'`. | source-verified |
| Flower harvest books the cut operation | `src/farmbench/tools/registry-work-order-harvest.ts` | `createOperationWorkOrder(state, 'harvest', …)` with `effectData.kind = 'harvest_crop'`. | source-verified |
| Unqualified worker refused | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | Requires `effectiveSpecialty === SPECIALTY_FOR_OPERATION[operation]`, i.e. `machine_operator` for `harvest`. Refuses `flower_cutter`. | source-verified |
| Skill changes cut rate/quality | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | Lot value = `base_price × quality.valueFactor × flowerCutHoursValueFactor(bookedHours)`. No `workerSkillFactor` call (it is only on the grain path in `crop-completion-harvest.ts:1490`). | source-verified |
| Specialised crew needed at posting | `src/farmbench/engine/labor.ts#postFlowerCutLabour` | Checks employed, cut-gloves PPE, hours > 0, daily shift cap only. No `specialty`, no `workerAvailable`, no skill check. | source-verified |

## Trace

- `createOperationWorkOrder` rejects any `operation` not in
  `WORK_ORDER_OPERATIONS` (`tools/registry-work-orders.ts:940`), so an agent
  cannot book a `cut_flowers` order directly.
- `operatorQualifiedForOperation(state, operatorId, 'harvest', order)` for a
  `flower_cutter` returns `false` at the specialty comparison
  (`effectiveSpecialty ('flower_cutter') !== requiredSpecialty ('machine_operator')`).
  For a `machine_operator` it returns `true` (skill floor 0.6).
- For the owner (`W-owner`) the gate returns `true` if fatigue < 90, so the
  owner may be bound to a flower harvest but the completion path then refuses
  `W-owner` because no `WorkerState` exists for the owner (see Stage 7/10).
- `postFlowerCutLabour` looks up `state.labour.workers` by id and only needs
  `worker.employed`; a `machine_operator`, a `stockperson` or any unspecialised
  hand can be charged for the cut.

## Result

The `flower_cutter` qualification is **unreachable** and the intended
"qualified cutter only" rule is **enforced in the wrong direction**: the
specialised hand is rejected while an unqualified machine operator is accepted.
This is FCC-01 (High) and FCC-02 (Critical).

## Fix (exact)

1. Add `'cut_flowers'` to
   `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`.
2. Add `cut_flowers: 'flower_cutter'` to
   `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`, and make
   `createOperationWorkOrder`/`registry-work-order-harvest.ts` select `cut_flowers`
   for `isFlowerCropId(cropId)`.
3. In `src/farmbench/engine/labor.ts#postFlowerCutLabour`, require the cutter
   seam specialty to equal `FLOWER_CUT_SPECIALTY.id` (or an earned credential)
   and call `workerAvailable(worker, hours)`.
4. In `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`,
   multiply the flower lot `valueCentsPerUnit` by
   `workerSkillFactor(state, order.operatorId)`.

## Regression scenarios

- **Positive:** `flower_cutter` seam + adequate skill cuts a mature stand inside
  the cut window; the lot's `valueCentsPerUnit` is strictly greater than an
  otherwise identical cut by a low-skill cutter.
- **Negative:** a `machine_operator` (no `flower_cutter` specialty) bound to a
  `cut_flowers` order is refused with `PREREQUISITE`/specialty code and the
  stand remains intact.
