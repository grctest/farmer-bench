# Stage 1 - Orientation

Does the agent see today's smoke index, lightning probability and allowable
tasks before it plans work?

## What works

- `get_field_status` and the weather view publish the consolidated window.
  `projectWeatherView` computes `assessWorkWindow` and returns
  `workWindow.spray/harvest/outdoor` with `status` and `code`
  (`src/farmbench/engine/observe-views.ts:1692-1695`, `:1757-1766`).
- When the seam is present the same view also publishes the raw
  `smokeIndex`, `lightningWindow` and `restartDelayHours`
  (`src/farmbench/engine/observe-views.ts:1750-1756`).
- `manage_work_windows action=read` returns the three verdicts, the day and
  the alert ids (`src/farmbench/tools/registry/work-windows.ts:42-59`), so an
  agent has a dedicated read as well as the observation tail.
- `workWindowAlerts` raises high-severity `workwindow:smoke` and
  `workwindow:lightning` notices with `manage_work_windows` as the enabling
  tool (`src/farmbench/engine/work-windows.ts:374-408`).

## What is broken or missing

- The dedicated read calls `assessWorkWindow(state, field?.trafficable ?? true)`
  with **no** `activeEvents`/`completedTick`
  (`src/farmbench/tools/registry/work-windows.ts:48`). The cached index already
  carries a wildfire bump applied at the Night pass, but a smoke event that
  starts after the cache is written is invisible to this read until the next
  night. The enforcement gate at dispatch does pass events
  (`src/farmbench/engine/scheduler/index.ts:614-618`), so read and enforcement
  can disagree within a day.
- Alerts are returned by id only from the tool (`work-windows.ts:56`); the
  message/severity lives only in the observation tail, so an agent using the
  dedicated tool does not see why the window is closed.

## Fix

- Pass `activeEvents: state.events` and `completedTick: state.clock.ticks` into
  the read's `assessWorkWindow` call so the tool matches dispatch.
- Return the alert objects (message, severity, enablingTool) from the tool
  instead of `alert.id`.
