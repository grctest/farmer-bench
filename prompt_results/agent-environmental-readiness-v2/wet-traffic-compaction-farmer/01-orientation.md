# Stage 1 — Orientation

**Lens question:** does `get_field_status` expose current compaction, soil moisture and
trafficability *before* an operation is committed, so the agent can see the wet-window
tradeoff?

## Design intent (docs)

- `lat.md/crops.md#Soil` — one soil model tracks water, temperature, nutrients, pH and
  **compaction per field**; `isTrafficable` gates fieldwork and `soilTrafficabilityReason`
  explains a blocked field.
- `lat.md/weather.md#Work windows` — trafficability is folded into the consolidated work
  window read; the `manage_work_windows` tool supports `enable` and `read`, and `read`
  accepts `fieldId` to supply field trafficability.
- `lat.md/weather.md#Daily weather` — daily weather (rain, thaw) is the exogenous driver
  of field water; field weather settles into soil through the quarter-day water slice.
- `lat.md/spatial-internals.md` — cell infiltration carries a compaction modifier, so
  compaction is a live physical input, not decoration.

## Source evidence (source-verified)

- `src/farmbench/tools/registry/observability.ts:498` registers `get_field_status`. Its
  field row publishes:
  - `trafficable` (`:588`) and `trafficabilityReason: soilTrafficabilityReason(field.soil)`
    (`:639`);
  - `soilWaterMm`, `soilTempC`, `texture` (`:589-599`);
  - `waterFilledPoreSpace: waterFilledPoreSpace(field.soil)` (`:637-638`);
  - `compaction: field.compaction ?? 0` (`:648`), plus `seedbedPrepared`/`seedbedQuality`,
    `limeStatus`, `rainMmLast24h/48h`, `seasonPrecipMm`, `tileInstalled`/`tileConditionPct`
    (`:649-664`);
  - `fieldWaterBudget` (`:635`) for the irrigation/drainage decision.
- `src/farmbench/engine/soil.ts:355-368` `waterFilledPoreSpace` is the live WFPS used by
  the read; `:466-476` `soilTrafficabilityReason` returns `frozen` below 2 °C, `saturated`
  at available-water ≥ 0.85 **or** WFPS ≥ 0.75, else `trafficable`; `:684-686`
  `isTrafficable` is just that reason check.
- `src/farmbench/engine/observe-views.ts:3417-3425` publishes `compaction`, `deepCompaction`
  and `rootingDepthCm` on the field observation; `:3175-3213` folds them into the
  `soil-grading` yield-limiter explain block.
- `src/farmbench/tools/registry/work-windows.ts` registers `manage_work_windows`; its
  `read` action concludes smoke/lightning/trafficability (`src/farmbench/engine/work-windows.ts:189-297`).
- `get_soil_status` (`observability.ts:2292-2308`) is an alias of `get_soil_report`
  (`observe.ts:905`), which returns soil tests, class and texture prior — **not** deep
  compaction (see finding F6 in `findings-and-fixes.md`).

## What works

The pre-commit orientation is real and sufficient for the narrow lens: a single
`get_field_status` call gives the agent the persisted compaction number, the live WFPS and
soil water, a boolean trafficability verdict plus a human reason, and the recent rain that
explains a wet window. Deep/subsoil compaction and rooting depth are disclosed through the
field observation, and the same `soilGradingQualityFactor` used at harvest is shown as a
yield limiter, so the agent can see the causal chain rather than a bare number.

## What is broken or missing for an AI agent

- The numeric **compaction** readout is a single field-level scalar; there is no per-zone
  or per-cell compactive state disclosed on `get_field_status`, even though the grid
  kernel prices infiltration per cell (finding F3).
- The alert for deep-compaction carryover points the agent to `get_soil_report` as the
  enabling tool, but that tool does not return the carried value (finding F6).
- **not-re-probed:** tool reachability through the dispatcher was not re-executed; it is
  inferred from registry registration and static wiring.

## How to fix

See findings F3 and F6 in `findings-and-fixes.md`: disclose per-zone compaction where zones
exist, and either add the deep-compaction/rooting fields to `get_soil_report` or change the
alert's enabling tool to `get_field_status`/`get_observation`, which do disclose them.

## Verdict for this stage

**Exposed and reachable** (source-verified), with a secondary-disclosure gap for the
subsoil fields.
