# Stage 1 - Orientation

Question: does the agent see irrigation-system presence, winterisation status and the deadline?

## What works

- **source-verified** `get_winterisation_status`
  (`src/farmbench/tools/registry/infrastructure.ts:593-648`) lists only fields that
  `hasIrrigationSystem` accepts (`src/farmbench/engine/water-rights.ts:1211-1225`: a persisted
  `WR-<field>` right, a `WELL-<field>` well, or a tracked pivot uniformity marker). Per field it
  publishes `winterised`, `overdue`, `dueDay`, `daysUntil`, `winterisedDay`, `burstActive`,
  `burstUntilDay` and an `enablingTool` that switches to `repair_burst_pipe` while a burst is live.
  Top-level it publishes `deadlineDay: 280`, `burstRepairCostCents: 65_000` and
  `enablingTool: 'winterise_irrigation'`.
- **source-verified** `get_water_status` (`src/farmbench/tools/registry/water.ts:284-296`) projects
  the same winterisation status plus `burst`, `burstUntilDay` and `repairDeadline` per field.
- **source-verified** `get_field_status` carries `fieldWaterBudget: fieldWaterBudgetView(...)`
  (`src/farmbench/tools/registry/observability.ts:635`) with a `winterisation` block
  (`src/farmbench/engine/water-rights.ts:2113-2257`).
- **source-verified** the observation infrastructure block
  (`src/farmbench/engine/observe-views.ts:2933-2954`) publishes `deadlineDay`, `dueCount`,
  `burstCostEstimateCents`, a field-local `forecastMinC`/`freezeRiskTonight` and an explicit
  advisory basis (`settlementInput: false`).
- **source-verified** an environmental alert fires once a field is overdue
  (`src/farmbench/engine/observe-alerts.ts:1275-1293`), naming `winterise_irrigation`.

## Gaps

- **W3 (Medium, new):** the overdue alert and the observation `dueCount` are not gated by
  `hasIrrigationSystem`. From day 281 every field - including dryland fields with no right, well or
  pivot - raises a high-severity "irrigation is not winterised ... call winterise_irrigation" alert
  (`observe-alerts.ts:1275-1293`) and is counted in `dueCount` (`observe-views.ts:2938-2950`), while
  `get_winterisation_status` correctly shows no such field and the winterise tool refuses it with
  `NO_IRRIGATION_SYSTEM`. The observation contradicts itself.
- **W4 (Low, new):** the alert exists only after the deadline; there is no day-270 or
  freeze-forecast warning while the close-out is still cheap and timely.
- **W5 (Low, new):** `get_winterisation_status` advertises `fieldId`/`field_id` in its provider
  schema (`src/farmbench/tools/input-schema-fallbacks.json`, `TOOL_ARG_KEYS_BY_NAME`) but the handler
  is `invoke: (state) => ...` and ignores them; a caller asking for one field gets every field.
- **F4 (Low, partially resolved):** `closeOutCostCents` is still absent from the status read, and
  `irrigationLocked` is not a named field (it is derivable from `burstActive`). The per-field
  `fieldWaterBudget` read has no burst fields at all.

## Fix

- `src/farmbench/engine/observe-alerts.ts:1275`: wrap the winterisation alert in the same
  `hasIrrigationSystem({...})` predicate used by the status tool (or filter the field list before
  the loop), and mirror the filter in `src/farmbench/engine/observe-views.ts:2938`.
- Emit a pre-deadline alert from day 270 (or whenever the freeze forecast is below 0 and the field
  is not winterised) with `daysRemaining` and `winterise_irrigation`.
- `src/farmbench/tools/registry/infrastructure.ts:599`: accept `args`, filter on `fieldId` when
  supplied (and echo it), or remove `fieldId` from the recorded argument surface.
- Add `closeOutCostCents: WINTERISATION_COST_CENTS` and `irrigationLocked: burstActive(...)` to
  `get_winterisation_status`, and `burstActive`/`burstUntilDay` to `FieldWaterBudgetView`.
