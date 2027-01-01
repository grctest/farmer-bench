# Stage 2 — Planting hand-off

## Scope

`useTransplantBatch` consumes a real batch into `createPlantingWorkOrder`, which binds resources or queues without silently substituting direct seed.

## Verdict

**Blocked (Critical, `source-verified`) on the default zoned field.** The hand-off is real (no direct-seed substitution), but the zoned completion path enforces a `populationFactor >= 0.2` floor that the batch cell cap cannot meet on the default 40-acre opening field. It also scales the zoned bonus by 100x too little, and the queued path never consumes the batch or banks the bonus.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Public tool / schema | `plant_transplants`, order 154, domain `field_work`, phase `M/A/E`, `additionalProperties: false`; properties `fieldId`/`field_id`, `batchId`/`batch_id`, `frostOverride`/`frost_override`; `required: ['batchId']` (`crop-animal-expansion.ts:937-1000`). |
| Registration / availability | Same entry array as `raise_transplants`; no `placeholder`, no `available` predicate, no `prerequisite`; admitted in `M/A/E` by `availableToolsForState` (`registry.ts:1092-1138`). |
| Handler | `plant_transplants` looks up `batch` by id (`UNKNOWN_ID` if absent), calls `createPlantingWorkOrder` with `{transplantBatch: true, transplantCells: batch.cells, transplantBatchSnapshot: batch}` (`crop-animal-expansion.ts:972-1000`). On `QUEUED` persists the queued order and returns `PLANTING_NOT_BOUND` naming `activate_work_order` (`:1002-1018`). Only when a bound order is returned (`active`/`reserved`) does it call `useTransplantBatch` (`:1033-1039`). |
| Engine hand-off | `createPlantingWorkOrder` (`registry-work-order-planting.ts:668`) routes zoned fields to `createZonedPlantingWorkOrder` (`:862-875`, `:1861`). Both verify the batch snapshot matches crop/cells (`:987-1001`, `:2063-2078`), compute population via `seedPopulationOutcome` (`:120-171`), skip seed-inventory and seed-cash settlement (`seedSettlementRequired: false`, `seedExpenseCents: 0`, `:1632-1636`, `:2185-2190`), and store `transplantBatchSnapshot` on the effect data (`:1477`, `:2210`). |
| Consumption / banking | `useTransplantBatch` (`transplants.ts:441-509`) re-checks readiness/window, calls `transplantEstablishmentPreview` (`health × weather`), writes `field.transplantBonusPct` and (unless exactly 1) `field.transplantHealthPct`, then removes the batch from `extendedSystems.transplants.batches`. For zoned fields the handler copies `transplantHealthFactor` and `transplantBonusPct` into the order effect data and clears the field markers (`crop-animal-expansion.ts:1047-1082`). |
| Dispatcher / validation | `invokeTool` → `invokeToolCore` → closed-schema `validateToolArgs` → handler; every non-read-only result is re-validated by `assertStateInvariants` before commit (`runner/dispatcher.ts:1658-1684`). Rejections return non-destructive tool envelopes. |
| Work-order completion | Whole-field: `applyCropWorkOrderCompletion` → `applyPlantCompletion` (`crop-completion.ts:785`); `transplantHealthFactor` multiplies `planterPopulationFactor` (`:943-956`), `establishmentBonusPct` folds `field.transplantBonusPct` into the ceiling (`:1016-1020`, `:1052-1066`), and the markers are consumed (`:1228-1229`). Zoned: `scheduler/index.ts:1182` → `applyZoneDECommit` (`crop-zone-commit.ts:1089`); population is `populationFactor * transplantHealthFactor` (`:1201-1212`), seed quality is `seedQuality * (1 + transplantBonusPct / 100)` (`:1218-1222`), and each zone is planted through `plantZone`/`replantZone` (`crop-zones.ts:503`, `:1108`). |
| Scheduler / binding / queue | `maybeActivateCropWorkOrder` (`registry-work-orders.ts:2987`) binds or returns `QUEUED` on pure capacity pressure (`:2973-2983`). `cancel_work_order` and the carry-over/expiry paths call `restoreTransplantBatchAfterAbandonedPlanting` (`scheduler.ts:539`, `scheduler/carry-over.ts:778`, `scheduler/index.ts:150`, `:2467`). |
| Persisted state / invariants | Order effect data carries `transplantBatchSnapshot` (`scheduler/work-orders.ts:194-197`). `invariants.ts:1105-1107` requires order `populationFactor > 0`; `:1202-1204` requires stand `populationFactor > 0`; `invariants-advanced-systems.ts:443-447` requires zone `populationFactor` in `0.2..1.5`; `crop-zones.ts:413-422` (`validateZonePlant`) throws `VALIDATION_ERROR: populationFactor must be within 0.2..1.5`. |
| Observation / alerts | `transplantAlerts` (`stage-4`) and the `transplants` observation slice expose batch readiness; the work order and field stand are visible via `get_work_orders`/`get_observation`. |
| Ledger / NAV settlement | No seed cost for transplant (`seedCostCents = 0`); plug cash was already posted at raise. Machine/operator capacity is still bound and worn at completion as for any plant order. No plug inventory lot is created, so no NAV duplicate. |

## Full trace

`plant_transplants` → batch lookup → `createPlantingWorkOrder(transplantBatch)` → (zoned) `createZonedPlantingWorkOrder` → `seedPopulationOutcome` pop factor → `createOperationWorkOrder` → `maybeActivateCropWorkOrder` → active/reserved → `useTransplantBatch` (field markers, batch removed) → zoned: patch effect data + clear markers → later phase tick: `applyZoneDECommit` → `plantZone` → `validateZonePlant` → zone stand written → `assertStateInvariants`.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass (a batch is consumed only through this handler; no caller-forged cells) |
| Executed | Fail on default zoned fields: the work order is created and bound, then its completion throws inside the tick (`applyZoneDECommit` rethrows `zone commit failed ... populationFactor must be within 0.2..1.5`). |
| Effective | Fail on zoned fields: the bonus is divided by 100 for zones (`crop-zone-commit.ts:1218-1222`); queued orders never receive health/bonus at all. |
| Observable and recoverable | Partial: `PLANTING_NOT_BOUND` names `activate_work_order`, but the completion failure is an invariant/harness error rather than a named transplant rejection. |
| Settled and durable | Fail on the default opening: the throw aborts the tick after a real order was booked. |
| Repeatable | Fail on the default 40-acre field for every published crop (arithmetic below). |

## Source-derived impossibility (default opening)

- Default `F-001` is 40 acres, split by `buildOpeningStripZonesForField` into two 20-acre zones (`scenario.ts:304-345`, `:704-731`). `plant_transplants` books both zones (`bookedAcres = 40`), and the batch cap is 20,000 cells.
- `seedPopulationOutcome` (`registry-work-order-planting.ts:134-139`) yields `popFactor = min(1, cells / (targetPlantsPerAcre * 40))`.
- At the cap: pumpkin 20,000 / 210,000 = 0.095; dry bean 0.0048; potato 0.028; sugar beet 0.0091; cut flowers 0.011; sunflower flowers 0.028. Every value is below the 0.2 floor enforced by `validateZonePlant` and the zone invariant.
- The whole-field path explicitly allows a `popFactor > 0` transplant stand (`registry-work-order-planting.ts:141-146`); the zoned path does not, so the two settlement paths disagree.
- On any field where `0.2 * targetPlantsPerAcre * bookedAcres > 20,000` (including the 40-acre default for all six crops), the first completion throws and the tick is lost.

## Findings touching this stage

- F102-03 (Critical), F102-04 (Medium), F102-05 (Medium), F102-10 (Low).


## Post-remediation status (2026-12-31)

The findings touching this stage (F102-02 through F102-11) are implemented and verified; see `findings-and-fixes.md` → "Implementation status" for changed symbols and test evidence. The stage verdict above is preserved as the original pre-remediation snapshot.
