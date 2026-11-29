# Findings and fixes — transplant nursery farmer

Re-derived from current source at HEAD `b170effb` (2026-11-28). All three prior findings still reproduce; each exact symbol was re-opened. Regression scenarios are **proposed, not executed**. All claims **source-verified**.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F102-01 | High | 3,5 | `transplantWeatherFactor:198-203` is used only to scale the ≤2.5% `establishmentBonusPct` (`transplants.ts:235-242`). `TransplantBatchState` (`:70-79`) has no health field, and `crop-completion.ts#planterPopulationFactor:787`/`#yieldPopulationFactor:864` never read a transplant factor, so a frost-killed plug (factor 0.9) still establishes a full-value crop. | `src/farmbench/engine/transplants.ts#transplantWeatherFactor:198`, `#useTransplantBatch:206`, `TransplantBatchState:70`; `src/farmbench/engine/crop-completion.ts#planterPopulationFactor` | Add persisted `healthPct` on `TransplantBatchState`, derive it from `transplantWeatherFactor` and frost days during the raising window, and feed it into stand population/quality (multiply `planterPopulationFactor` at completion); treat sub-threshold health as a failed stand, not a 2% bonus haircut. | Raise a plug in mild weather, plant in-window, assert full stand and bonus. | Raise a plug through a frost day, plant in-window, assert reduced stand/quality and no full-value lot. |
| F102-02 | Medium | 4 | `transplantAlerts:261-287` emits only `id`/`kind`/`message`/`severity`; greenhouse status mirrors the same. `TRANSPLANT_REQUIRES_NURSERY`, `TRANSPLANT_NOT_READY` and `TRANSPLANT_EXPIRED` carry no `requires`/`enablingTool`, so readiness/expiry has no named next step. | `src/farmbench/engine/transplants.ts#transplantAlerts:261`, `#raiseTransplants`, `#useTransplantBatch`; `src/farmbench/tools/registry/greenhouse.ts` | Add `requires`/`enablingTool` to the alert shape (`plant_transplants`, `build_greenhouse` where relevant), project them in greenhouse status, and add `enablingTool` to nursery/expiry rejection data. | A ready-batch alert includes `enablingTool:'plant_transplants'`. | A missed-window call returns `TRANSPLANT_EXPIRED` with a named next action and unchanged state. |
| F102-03 | Low | 1,4 | Batch ids are `TRANS-${yearIndex}-${batches(state).length + 1}` (`transplants.ts:160`) and can be reused after consumption; `TRANSPLANT_REQUIRES_NURSERY` has no enabling tool, making the hidden nursery prerequisite hard to discover. | `src/farmbench/engine/transplants.ts#raiseTransplants:160`, `#transplantAlerts` | Derive the id from a monotonic high-water counter persisted on `TransplantState` (as `apiary` does with `apiaryColonyHighWater`) and add `enablingTool:'build_greenhouse'` to the nursery refusal. | Raise, plant, raise again and assert the second id differs from the consumed one. | Register a batch with a colliding id and assert a uniqueness/`RECORD_CAP_EXCEEDED` guard holds. |

## Now-fixed / resolved since prior audit (source-verified)

- Planting hand-off live through `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; a consumed batch becomes a real work order (no direct-seed substitution).
- `replantRecommended` counts as a failed stand at `registry-work-order-planting.ts:593-596` (recent change).
- `TRANSPLANT_CROPS` gained flower crops — catalog expansion only.

## Checked non-findings

- Cell/capacity checks (`MAX_TRANSPLANT_BATCHES` 12, `MAX_TRANSPLANT_CELLS` 20,000) prevent a forged id from minting capacity.
- Ready/expiry windows are computed from absolute days and survive year boundaries.
- Batch consumption is synchronous and non-destructive on rejection.
