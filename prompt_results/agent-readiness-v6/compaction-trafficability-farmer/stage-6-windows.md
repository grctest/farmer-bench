# Stage 6 -- Windows

`manage_work_windows action=read|enable` (`M/A/E`) and `get_field_microclimate` (`*`);
`workWindowForDay`, `advanceWorkWindowNight`, `assessWorkWindow`.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `manage_work_windows` `work-windows.ts:22`; `get_field_microclimate` |
| Reachable | pass | `M/A/E` / `*` |
| Executed | pass | `advanceWorkWindowNight` from `createLaborSystem` (`labor-system.ts:506`) |
| Effective | pass | smoke/lightning/trafficability statuses feed spray/harvest/outdoor gates |
| Observable/recoverable | pass | `workWindowAlerts` (`work-windows.ts:374`) |
| Settled/durable | pass | cached `today` persisted, next-day advance |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `manage_work_windows`, `get_field_microclimate`.
- Engine: `workWindowForDay` (`src/farmbench/engine/work-windows.ts:94`),
  `advanceWorkWindowNight` (`:148`), `assessWorkWindow` (`:189`),
  `workWindowGate` (`:304`), `workWindowGateForOrder` (`:340`),
  `workWindowOperationForOrder` (`:331`), `workWindowAlerts` (`:374`).
- Night caller: `createLaborSystem` (`src/farmbench/engine/labor-system.ts:506`).
- Scheduler read: `workWindowForDay` (`scheduler/index.ts:588`).
- Persisted state: `extendedSystems.workWindow.today`.
- Source symbol: `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight`,
  `#assessWorkWindow`.
- Evidence class: **source-verified**.

## Result

Fully functional at the source level: default-enabled caching, Night advance and next-day
recovery all have live callers.
