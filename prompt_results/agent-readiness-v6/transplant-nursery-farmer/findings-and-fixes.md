# Findings and fixes — the transplant nursery farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Planting hand-off — RESOLVED.** `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts`) turns a consumed batch into a real work order (no direct-seed substitution); `replantRecommended` counts as a failed stand; `TRANSPLANT_CROPS` gained flower crops.

## Still open

### F102-01 — High — frost-killed plug still establishes full-value crop

**source-verified.** `transplantWeatherFactor` (`engine/transplants.ts:198-206`) only scales the ≤2.5% `establishmentBonusPct`; `TransplantBatchState` (`:70-79`) has no health field (verified) and `crop-completion.ts#planterPopulationFactor` never reads a transplant factor, so a frost-killed plug still establishes a full-value crop.

**Fix (exact symbol):** add persisted `healthPct` on `src/farmbench/engine/transplants.ts#TransplantBatchState`, derive it from `transplantWeatherFactor`/frost days, and multiply it into `planterPopulationFactor` at completion.

**Positive regression:** raise a plug in mild weather, plant in-window, assert full stand and bonus; **Negative regression:** raise a plug through a frost day, plant in-window, assert reduced stand/quality.

### F102-02 — Medium — transplant alerts lack enabling tools

**source-verified.** `transplantAlerts` (`engine/transplants.ts:261`) emits only id/kind/message/severity; `TRANSPLANT_REQUIRES_NURSERY`/`NOT_READY`/`EXPIRED` carry no `requires`/`enablingTool`.

**Fix (exact symbol):** add `requires`/`enablingTool` to `src/farmbench/engine/transplants.ts#transplantAlerts` and project them in greenhouse status.

**Positive regression:** a ready-batch alert includes `enablingTool:'plant_transplants'`; **Negative regression:** a missed-window call returns `TRANSPLANT_EXPIRED` with a named next action.

### F102-03 — Low — batch ids reuse array length

**source-verified.** `raiseTransplants` (`engine/transplants.ts:160`) mints `TRANS-${yearIndex}-${batches(state).length + 1}`, reusable after consumption; `TRANSPLANT_REQUIRES_NURSERY` has no enabling tool.

**Fix (exact symbol):** derive the id from a monotonic high-water counter on `src/farmbench/engine/transplants.ts#TransplantState` and add `enablingTool:'build_greenhouse'` to the refusal.

**Positive regression:** raise, plant, raise again and assert distinct ids; **Negative regression:** register a colliding id and assert the uniqueness guard holds.

