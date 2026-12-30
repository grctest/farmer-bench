# Stage 9 — Interaction with the crop and implement

**Status: Partially functional** (source-verified only).

The completion seam persists the cut, the cut counter, bunch inventory and
grade, and the flow is gated by a crop-scoped `flower_cutter` implement and a
cooler. The implement gate is right; the crew gate is on the wrong axis.

## Evidence matrix

| Requirement | Symbol | Current behaviour | Evidence |
|---|---|---|---|
| Cut completes crop state | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | increments `cutsThisYear`, resets stand between cuts, clears after final cut, writes field history | source-verified |
| Bunch lot persistence | `harvestToInventory` (`FL-<order.id>`) | grade, `storageQuality`, `bunch` unit, `valueCentsPerUnit` | source-verified |
| Cooler gate | `flowerCoolingGate` in `crop-completion.ts` | queues the order with `COOLING_REQUIRED` when no serviceable cooler | source-verified |
| Implement gate | `machineCapabilityVerdict` (`machine-capability.ts:942`) | refuses a grain combine header for flower crops; requires a bound harvest-capable implement whose `crop_scope` includes the crop | source-verified |
| Operator qualification | `operatorQualifiedForOperation` | flower harvest requires `machine_operator`, not `flower_cutter` | source-verified |
| Skill persists across cuts | `WorkerState.skill` / seam specialty | persisted on worker; `workerSkillFactor` not applied to flower lot | source-verified |
| Cut readiness | `flowerStandHarvestReady` (`phenology.ts`) + `flowerCutWindowAllows` | flowering stage, inside catalog cut window, cuts owed | source-verified |

## Trace

1. Booking: `harvest_field` → `registry-work-order-harvest.ts` checks
   `flowerStandHarvestReady`, trailing `FIELD_CROP_WORK_PENDING` guard, and the
   `handHarvestCrewCovers` gate (for cut flowers the published crew is 4).
2. Dispatch: `runScheduler` → `operatorQualifiedForOperation` (requires
   `machine_operator`) and `machineCapabilityVerdict` (requires a
   `cut_flowers`/`sunflower_flowers`-scoped implement).
3. Completion: `applyCropWorkOrderCompletion` → `applyFlowerHarvestCompletion`
   re-checks readiness, cooler, then `postFlowerCutLabour`.
4. Persistence: `harvestToInventory` mints a bunch lot, sets `flowerCutting`,
   and the non-final cut resets the stand to `planted` with `cutsThisYear + 1`.

## Gap

The implement axis is correct, but the crew axis is inverted: a machine
operator passes the operator gate while a `flower_cutter` is refused. And the
cutter's skill/fatigue never influences the lot (Stage 2). See FCC-01/FCC-02.

## Regression scenarios

- **Positive:** a `flower_cutter` implement + a `flower_cutter`-qualified hand
  completes the cut, `cutsThisYear` increments, a bunch lot is persisted and
  the cooler holds it.
- **Negative:** a grain combine is refused with `IMPLEMENT_INCOMPATIBLE` and a
  `machine_operator` is refused with the specialty code; the stand is intact.
