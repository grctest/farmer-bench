# Stage 3 - Work windows

Question: do fit conditions gate the available work window?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **`assessWorkWindow` combines smoke, lightning and trafficability** into spray, harvest and outdoor assessments with status, reasons, code and enabling tool (`src/farmbench/engine/work-windows.ts:189-297`).
- **Trafficability closes harvest and outdoor, and spray when `sprayTrafficable` is false** (`work-windows.ts:236-290`), with `TRAFFICABILITY` as the code and `install_tile` as the enabling tool (`:247,261,273`).
- **`workWindowGate`** returns a structured `{ code, enablingTool, day, restartDelayHours }` for order owners (`work-windows.ts:300-330`).
- **`workWindowOperationForOrder` maps every operation** to spray/harvest/outdoor (`work-windows.ts:331-338`), so tillage, planting and irrigation are treated as outdoor and gated by trafficability.
- **Order creation and dispatch both consult the gate** (`src/farmbench/tools/registry-work-orders.ts:653`; `src/farmbench/engine/scheduler/index.ts:628-632`), and field-work refuses a closed window with `WORK_WINDOW_CLOSED` in the data (`src/farmbench/tools/registry/field-work.ts:185-210`).

## What is broken or missing

1. **The trafficability input differs by caller.** Order creation passes live `isTrafficable(field.soil)`; dispatch passes the cached `field.trafficable ?? true` (`scheduler/index.ts:628-632`); the field-work path passes `field.trafficable` (`field-work.ts:205`); the machinery pass uses live soil for `frozen` only. The same field can be open to one caller and closed to another in the same phase (MT-01, MT-03).
2. **`sprayTrafficable` defaults to true independently.** `assessWorkWindow(state, trafficable = true, ...)` resolves `sprayTrafficable = options.sprayTrafficable ?? true` (`work-windows.ts:200`), so `assessWorkWindow(state, false)` still reports an open spray window (MT-07).
3. **`trafficable` defaults to true.** A caller that forgets the argument gets an open window; the default is unsafe for the primary hazard.
4. **No per-operation fit distinction.** Every non-spray/harvest operation maps to `outdoor`, so a tillage window and a grain-hauling window share one verdict.

## Fixes

- Default `trafficable` and `sprayTrafficable` to the same required input (no default, or default false with an explicit override), and pass one resolved value from one helper.
- Move the scheduler after agronomy, or resolve live soil in the scheduler instead of the cache (MT-01).
- Add operation-specific windows where the physics differs (e.g. hauling on roads vs tillage on fields).
