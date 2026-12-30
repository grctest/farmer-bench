# 02 — Transplants

## Scope

`raise_transplants` and `plant_transplants`; `TRANSPLANT_CROPS` compatibility, batch dating/expiry, cell and capacity limits, one-time `useTransplantBatch` consumption, establishment bonus, and work-order activation rather than silent planting.

## Audit header

- Seed: `--seed 1` (recorded, not executed)
- Ruleset: `realism_v1`
- Opening: 40-acre Home place, two 20-acre zones, no nursery/greenhouse, no transplant batches
- Horizon: 365 days
- Probe: none; source-verified only

## Evidence matrix

| Gate | Result | Source trace | Evidence class |
|---|---|---|---|
| Exposed | Pass | `raise_transplants` and `plant_transplants` each have one admitted `providerVisibleTools()` entry in `cropAnimalExpansionToolEntries`; phase `M/A/E`; no placeholder. `raise_transplants` schema admits `field_id`, `crop_id`, `cells` (with aliases in validation). `plant_transplants` admits `batchId`, `batch_id`, `fieldId`, `field_id`, `frostOverride`, `frost_override`. | source-verified |
| Reachable | Partial | Both tools are callable from an opening farm. `raise_transplants` requires an existing nursery/greenhouse field plus cash; `TRANSPLANT_CROPS` includes `cut_flowers` and `sunflower_flowers`. However, the opening 40-acre field cannot be populated at commercial cut-flower density with the 20,000-cell batch cap (F-02). | source-verified |
| Executed | Fail on queued path | `plant_transplants` calls `createPlantingWorkOrder`; when it returns `QUEUED`, the handler persists the work order but returns `PLANTING_NOT_BOUND` without calling `useTransplantBatch`. The later activated order has no completion hook that consumes the batch or applies the establishment bonus (F-01). | source-verified |
| Effective | Pass on the bound path; fail on queued activation | On an `active`/`reserved` planting order, `useTransplantBatch` consumes the batch and stamps `transplantHealthPct`/`transplantBonusPct`; planting completion folds those into yield potential. On the queued → activated path, neither stamp nor consumption occurs. | source-verified |
| Observable and recoverable | Partial | `manage_greenhouse action=status` returns transplant batches, ready/expiry dates, alerts and enabling tools; `get_observation` returns `transplants` counts and night preview. A queued order points at `activate_work_order`, but that advertised recovery does not finish the transplant contract. | source-verified |
| Settled and durable | Partial | Batch consumption and field establishment are persisted; `assertExpansionState` validates batch count, cell bounds, dates, and health. The queued path violates the one-time-consumption invariant by leaving the batch reusable after planting. | source-verified |

## Complete stage trace

| Public tool/action | Schema / registration | Availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `raise_transplants` | `cropAnimalExpansionToolEntries`; phase `M/A/E`; generated closed schema; fields `fieldId/field_id`, `cropId/crop_id/crop`, `cells` (1..20,000) | No state predicate; handler validates nursery/greenhouse field, crop compatibility, cash, and capacity | `raiseTransplants` creates a dated batch, charges per-cell cost, sets ready window, and appends to `extendedSystems.transplants.batches` | `advanceTransplantNight` in `labor-system.ts` advances batch readiness/health; `createLaborSystem` includes the call | Batch state is bounded by `MAX_TRANSPLANT_BATCHES`; `assertExpansionState` enforces `cells >= 1`, dates, health 0..100 | `get_observation` shows batch counts; `manage_greenhouse status` shows batch rows, ready windows, `transplantAlerts` | Cash debit posted at raise; field/operation ledger as applicable | `src/farmbench/engine/transplants.ts#raiseTransplants`, `#TRANSPLANT_CROPS`, `#transplantAlerts`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified |
| `plant_transplants` | `cropAnimalExpansionToolEntries`; phase `M/A/E`; `batchId` required; `fieldId`, `frostOverride` optional; generated schema expands aliases | Requires a ready batch; `createPlantingWorkOrder` can bind or queue depending on machine/operator capacity | Handler finds batch, calls `createPlantingWorkOrder` with `transplantBatch: true`, `transplantCells`, and a batch snapshot. For `OK` with active/reserved status it calls `useTransplantBatch`; for `QUEUED` it returns `PLANTING_NOT_BOUND` with `enablingTool: activate_work_order`. | Completion is executed by the scheduler through `applyCropWorkOrderCompletion`; no `useTransplantBatch` call exists in completion code | `useTransplantBatch` removes the batch and stamps `transplantHealthPct`/`transplantBonusPct` on the field (or zone order). `assertExpansionState` validates the state. Queued path leaves the batch in place after eventual completion (F-01). | `manage_greenhouse status` and `get_observation` show batch/alert state; `PLANTING_NOT_BOUND` names activation tool but not the missing consumption | Cash cost for cells is charged at raise, not planting; no seed expense for transplant path | `src/farmbench/tools/registry/crop-animal-expansion.ts#plant_transplants`; `engine/transplants.ts#useTransplantBatch`; `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Establishment bonus via normal planting | `plant_transplants` → `createPlantingWorkOrder` → scheduler completion | Bound order has active/reserved status | `createPlantingWorkOrder` derives `populationFactor` from `transplantCells / (targetPlantsPerAcre * bookedAcres)`; `applyPlantCompletion` applies `transplantHealthPct` and `transplantBonusPct` to yield potential | Scheduler completion / `applyCropWorkOrderCompletion` | Yield potential and stand state persist in `FarmState.fields`; zone orders persist `transplantHealthFactor`/`transplantBonusPct` | Field and observation yield/stand reads show the resulting stand; no separate establishment readout | No direct cash settlement at planting for cell cost | `src/farmbench/tools/registry-work-order-planting.ts#seedPopulationOutcome`; `engine/crop-completion.ts#applyPlantCompletion` | source-verified |

## Source-derived capacity arithmetic

The opening field is 40 acres (two 20-acre zones). `cut_flowers` requires 45,000 plants/acre and has a 12,000 bunch/acre yield ceiling. With `MAX_TRANSPLANT_CELLS = 20_000`:

- 20,000 cells across 40 acres = 500 plants/acre = 1.11% of target density.
- Maximum full-stand yield = 12,000 bunch/ac × 40 ac × 0.01111 = about 5,333 bunches (assuming quality 1 and perfect survival).
- Even for a single 1-acre field, 20,000 cells cover only 44.4% of the 45,000-plant target.
- The transplant cell cap therefore cannot produce a commercial-density 40-acre stand. This is a design limit, not a runtime failure; it is recorded as F-02.

## Stage findings

- **F-01 (Critical):** queued `plant_transplants` returns `PLANTING_NOT_BOUND`, and the later work-order completion does not consume the batch or apply the establishment bonus. The one-time batch contract is broken.
- **F-02 (High):** `MAX_TRANSPLANT_CELLS=20,000` cannot populate the 40-acre opening field at the catalog's cut-flower density; the high-input strategy reaches only about 1.1% of target population.

## Stage verdict

**Partially functional — source-verified.** The happy-path bound transplant flow exists and persists a real work order, but the explicitly advertised queued-activation path is incomplete and the scale cap prevents the opening field from supporting a full commercial flower stand.
