# Stage 1 — Orientation

See [README.md](README.md). This stage asks whether the agent sees today's smoke index, lightning probability, and allowable tasks.

## What works

- `Observation.weather` now carries `smokeIndex`, `lightningWindow` (when the seam exists) and a `workWindow` object with `spray`, `harvest` and `outdoor` statuses/codes (`src/farmbench/engine/observe.ts:904-931`; built at `src/farmbench/engine/observe-views.ts:985,1027-1044`). [[lat.md/weather#Work windows]]
- `manage_work_windows action=read` (`src/farmbench/tools/registry/work-windows.ts:18-61`) returns the three consolidated verdicts for a field; `get_spray_stop_status` (`src/farmbench/tools/registry/observability.ts:1327-1384`) returns a work-window verdict plus a stop-rule breach; `get_field_microclimate` (`observability.ts:980-1050`) exposes spray/outdoor verdicts per field.
- `workWindowAlerts` (`src/farmbench/engine/work-windows.ts:203-239`) emits high-severity `workwindow:smoke` / `workwindow:lightning` alerts with `enablingTool:'manage_work_windows'`, and alert-named tools are promoted into the 200-name prompt slice (`src/farmbench/providers/prompt.ts:282-293`) — the prior audit's discovery gap is resolved.
- Fallback schemas expose `action`, `fieldId`, `field_id`, `smokeIndex` ([[lat.md/tool-domains#Schema fallbacks]]).

## What is broken / missing for an agent

1. `manage_work_windows action=enable` still defaults its seed to the literal `'farmbench'` (`src/farmbench/tools/registry/work-windows.ts:34`) even though `createClimateSystem` already enables the seam with the real run seed (`weather.ts:956-961`). An agent that calls `enable` first still creates a one-day mismatched flag before the Night refresh.
2. The `outdoor` verdict's `reasons` (trafficability, smoke) are computed but not returned by the read tools, so the agent sees a code without the actionable cause except via alerts.

## How to fix

- Pass `context.seed` into `enableWorkWindows` in the tool handler, or make `enable` a no-op when the seam already exists with the correct seed; include `reasons`/`restartDelayHours` in read-tool data.
