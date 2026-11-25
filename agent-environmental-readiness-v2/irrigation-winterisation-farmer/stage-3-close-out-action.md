# Stage 3 — Close-out action

**Question:** can the agent actually winterise and mutate system state (`servicePivot` / `winterise_irrigation`)?

## What works

- The canonical close-out is the `winterise_irrigation` work-order tool (`src/farmbench/tools/registry/field-work.ts:304-315` → `registry-work-orders.ts#createWinteriseIrrigationWorkOrder:1308-1394`). It checks `hasIrrigationSystem`, creates an operation work order, and:
  - with no machine/operator, auto-completes and stamps `winterisedYearIndex`/`winterisedDay` via `applyWinteriseCompletion` (`:1379-1394`);
  - with machine/operator, activates through `maybeActivateCropWorkOrder(..., { requireRunnable: false })` (`:1370-1377`), with eventual settlement stamping the field.
- `applyWinteriseCompletion` is a real state mutation (`water-rights.ts`), and settlement is covered by `crop-completion.ts`.

## What is broken / missing for an agent

- **`servicePivot` is not the close-out.** The prompt names it as the stage-3 action, but `servicePivot` (`src/farmbench/engine/water-operations.ts:282-316`) charges 6,000¢ and raises `pivotUniformityPct` by 8; it never writes `winterisedYearIndex`/`winterisedDay`. Worse, `hasIrrigationSystem` uses `pivotUniformityPct` as an existence signal, so servicing a pivot makes the field *more* visible to the burst check (`water-rights.ts:715+`). An agent that follows the prompt literally will still burst (F-50-02).
- The machine/operator branch returns `QUEUED` with only `dueDay`/`warnings`, no explicit `winterisedPending: true`, `workOrderId`/`workOrderStatus` or `enablingTool: 'activate_work_order'` (`:1371-1377`). The agent cannot tell the close-out has not landed (F-50-03).

## How to fix

Correct tool descriptions, prompts and `lat.md/land-water.md#Water operations` to state that pivot service is uniformity maintenance, not winterisation; have `manage_water_ops action=pivot` return `winterisationStanding` pointing at `winterise_irrigation`. On the queued branch, return `winterisedPending: true`, `workOrderId`, `workOrderStatus` and `enablingTool: 'activate_work_order'`.

**Docs:** `lat.md/land-water.md#Water operations`, `lat.md/tool-domains.md#Work-order tools`.
