# Stage 7 — Visible degradation

Question: is the cap fallback observable to the agent through state or observation, not only an internal log?

## What works

- **source-verified** the fallback is persisted on the order as `coverage.maskDetail` and rendered
  by `workOrderCoverageNote` into `{ mapState, reason: 'cell-cap', capValue }`
  (`work-orders.ts:1418-1447`), which the order view (`registry/scheduler.ts:1149`) and the
  observation (`observe-views.ts:2069`) expose.
- **source-verified** the live scheduler forwards the run-cap note as a `WORK_ORDER_MASK_FALLBACK`
  effect (`scheduler/index.ts:1120-1138`).
- **source-verified** the separate LOD downgrade is published as `GRID_LOD_DOWNGRADE` in the
  Morning briefing and in the grid tool's LOD block.

## Gaps

- The cell-cap note reaches the agent only through the order view/effect, not the grid status tool; and no observation field summarizes "this field's mask is permille because of the cap".
- The LOD downgrade and the mask fallback are unrelated degradations with different surfaces, which an agent can conflate.

## Fix

- Surface `maskDetail` per field in the grid status tool next to the LOD block, with distinct labels.
