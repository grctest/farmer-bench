# Stage 3 — Work windows

Question: do fit conditions gate the available work window, or only add advice?

## Design intent

`lat.md/weather.md#Work windows` says `assessWorkWindow` combines smoke, lightning and field trafficability into spray/harvest/outdoor statuses with enabling tools.

## What works (source-verified)

- `src/farmbench/engine/work-windows.ts#assessWorkWindow(state, trafficable = true)` (`:122-175`) returns `spray`, `harvest` and `outdoor` assessments. `outdoor.status` is `closed` when `lightning || !trafficable` (`:158-164`), with code `TRAFFICABILITY` and enabling tool `install_tile` (`:170-173`). `spray`/`harvest` share the lightning/smoke verdict.
- `#workWindowGate(state, operation, trafficable)` (`:183-201`) returns the canonical code, enabling tool, cached day and `restartDelayHours`, so work-order owners can refuse with an actionable reason.
- `advanceWorkWindowNight` caches the **upcoming** day (day+1, rolling into next year) at `:110-118`, so morning reads see the day about to be worked.
- `get_field_status` calls `assessWorkWindow(state, field.trafficable)` (`observe-views.ts:1911,2508`), so the window shown is field-specific; `get_observation` uses a farm-wide `fields.some(field => field.trafficable)` (`observe-views.ts:1435-1438`).
- `manage_work_windows` is registered (`tools/registry/work-windows.ts:6,48`) with fallback keys `action`, `fieldId`, `field_id`.

## What is broken / missing for an AI agent

- `assessWorkWindow` closes only `outdoor` for trafficability; `spray` and `harvest` assessments are computed from lightning/smoke alone (`:136-153`), so a saturated field still shows `spray.status: 'open'`. The scheduler separately blocks the work order (stage 4), but the work-window read misleads an agent choosing between spray/harvest/outdoor operations.
- The farm-wide `get_observation` view uses `some(field => field.trafficable)`: one trafficable field keeps the aggregate outdoor window open even if the target field is saturated.

## How to fix

- Pass field trafficability into all three assessments (or document that spray/harvest gating happens only in the scheduler) and publish a per-field `outdoor` verdict everywhere.
- Replace `some` with an all-fields verdict plus a list of blocked field ids in the aggregate view.
