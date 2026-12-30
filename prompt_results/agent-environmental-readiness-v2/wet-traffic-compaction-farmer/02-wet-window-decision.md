# Stage 2 — Wet-window decision

> Do `work-windows` and trafficability gate a heavy pass, so driving on a field at field capacity is a real decision with a cost?

## What the docs promise

- `lat.md/weather.md#Daily weather` and `lat.md/weather.md#Work windows` — smoke/lightning flags plus a consolidated spray/harvest/outdoor read; trafficability gates fieldwork.
- `lat.md/crops.md#Soil` — `isTrafficable` gates fieldwork and `soilTrafficabilityReason` explains a blocked field.
- `lat.md/tool-catalog.md#Field and animals` — field-work tools expose the "untrafficable field is refused by default; pass `trafficOverride:true` ... extra mud wear/fuel settlement" contract.

## What the probe shows (seed 1)

### Work-window read

At day 1 before any tick the optional `extendedSystems.workWindow` seam is absent (`workWindowAtOpening: null`). The climate system enables it on the first tick (`createClimateSystem` → `enableWorkWindows`), and `manage_work_windows action=enable` also works (`OK`, `enabled: true`).

On the opening trafficable field (`readOpen`):

- `spray`, `harvest`, `outdoor` → `status: marginal`, `reasons: ["smoke:42"]`, `code: OK`.

After the field is marked saturated (water at field capacity, `trafficable: false`):

- `harvest` → `status: closed`, `code: TRAFFICABILITY`, `reasons: ["trafficability","smoke:42"]`, `enablingTool: install_tile`.
- `outdoor` → `status: closed`, `code: TRAFFICABILITY`.
- `spray` → still `status: marginal`, `reasons: ["smoke:42"]`, `code: OK` — **trafficability is not reflected in the spray verdict**.

`assessWorkWindow(state, field?.trafficable ?? true)` takes the second positional argument as `trafficable` for the harvest/outdoor verdicts, while the spray verdict reads `options.sprayTrafficable` (default `true`). `manage_work_windows` passes no options, so its consolidated read tells the agent spraying is fine on a saturated field even though `spray_field` calls `workWindowBlock` with `sprayTrafficable`.

### Gating at the tools

With the field saturated (loam, `waterMm: 200`, i.e. field capacity, PAW fraction 1.0):

| Call | Result |
|---|---|
| `start_work_order {operation:'till'}` (no override) | **`HARNESS_ERROR`** — "tool start_work_order returned unregistered result code TRAFFICABILITY" |
| `start_work_order {operation:'till', trafficOverride:true}` | `OK`, order carries `trafficOverride: true` |
| `plant_field {fieldId:'F-001', cropId:'corn', seedUnits:1340000}` | `FIELD_NOT_TRAFFICABLE` (`soilTrafficBlock: 'saturated'`) |
| `plant_field {... trafficOverride:true}` (in the debit probe) | `OK` (order created and completed) |
| `harvest_field {fieldId:'F-001'}` | `PRECONDITION_FAILED` with `code: WORK_WINDOW_CLOSED`, `reason: TRAFFICABILITY`, `enablingTool: install_tile` |

The till refusal is not a clean domain rejection: `workWindowGateForOrder` returns the raw verdict code `TRAFFICABILITY`, which is not in `CANONICAL_TOOL_ERROR_CODES`, so the dispatcher classifies the handler result as a `HARNESS_ERROR` and records it in `session.harnessErrors` (attempt-level fault). `workWindowBlock` in `tools/work-window-gates.ts` does the wrapping correctly for harvest/spray (`PRECONDITION_FAILED` / `WORK_WINDOW_CLOSED`), but the `start_work_order` path returns the raw code.

### Mid-order wetting

An active till order whose field becomes non-trafficable is paused correctly: `status: paused_weather`, `pausedReason: 'field not trafficable'`, `progressPct: 0` (seed 1, after one phase). The scheduler checks `(!field.trafficable && !trafficOverrideFor(order))` in its dispatch, active-order, resume and preemption loops.

### The cost of overriding

Forced pass physics (pure helpers, `purePhysics.forcedPassCost`):

- field-capacity forced pass: `weatherWearMultiplier = 3.75` (mud 2.5 × forced 1.5) and `terrainFuelUplift = 0.25` (0.15 mud + 0.10 forced);
- dry pass: `1` and `0`.

So driving on a field at field capacity **is** a real decision with a real cost once the agent forces it through `trafficOverride`. The refusal itself is the problem (see above).

### Operation classification

`workWindowOperationForOrder` maps `till`/`plant`/`fertilize` → `outdoor`, `spray` → `spray`, `harvest` → `harvest`.

## What works

- Trafficability refuses work by default at 85% plant-available water (loam 182 mm, WFPS 0.455) and at WFPS ≥ 0.75, and the pending order is paused if the field turns wet mid-pass.
- An explicit `trafficOverride` is accepted, stamped on the order and carried into the scheduler/machinery wear path; the forced pass is priced (`x1.5` wear on top of mud, `+0.10` fuel on top of mud) and the machinery tick sees the override.
- `manage_work_windows` publishes a consolidated spray/harvest/outdoor read with enabling tools and the fuel/wear context is attached to the observation (`workWearMultiplier`, `terrainFuelUpliftPct`).

## What is broken / missing for an agent

1. **Till refusals surface as `HARNESS_ERROR`**, because `start_work_order` returns the unregistered code `TRAFFICABILITY` instead of a canonical code. This is the default outcome when an agent obeys the gate.
2. **The consolidated read's spray window ignores trafficability** while `spray_field` enforces it — a read/action disagreement.
3. The work-window seam is absent until the first simulation tick (`workWindowAtOpening: null`); an `assessWorkWindow` before the first tick silently reports every window open (all smoke/lightning neutral).
4. `manage_work_windows action=read` groups `trafficability` into harvest/outdoor only; there is no single "this field is blocked because …" verdict naming the enabling tool for till/plant (plant does return `FIELD_NOT_TRAFFICABLE` with `soilTrafficBlock`, but the outdoor read only says `TRAFFICABILITY`).

## Fixes

- In `src/farmbench/tools/registry-work-orders.ts` (`createOperationWorkOrder`, around the `workWindowGateForOrder` call), return `PRECONDITION_FAILED` with `{ code: WORK_WINDOW_CLOSED, reason: windowGate.code, enablingTool }` (mirroring `workWindowBlock`), or register `TRAFFICABILITY` in `CANONICAL_TOOL_ERROR_CODES`.
- In `src/farmbench/tools/registry/work-windows.ts`, call `assessWorkWindow(state, field?.trafficable ?? true, { sprayTrafficable: field?.trafficable ?? true })`.
- Initialise the work-window seam in `buildStartingState` (or have `assessWorkWindow` read `workWindowForDay` on demand) so the pre-tick read is not silently neutral.

## Evidence

- `runtime-probed`: `probes/probe-wet-traffic-compaction.seed1.out` → `wetWindow`, `midOrderWet`, `purePhysics.forcedPassCost`.
- `source-verified`: `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `#workWindowGate`, `#workWindowOperationForOrder`; `src/farmbench/tools/work-window-gates.ts#workWindowBlock`; `src/farmbench/tools/registry-work-orders.ts` (around the gate); `src/farmbench/engine/scheduler/index.ts` (trafficability checks); `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`.
- `lat.md` anchors: `weather.md#Daily weather`, `crops.md#Soil`, `tool-catalog.md#Field and animals`.
