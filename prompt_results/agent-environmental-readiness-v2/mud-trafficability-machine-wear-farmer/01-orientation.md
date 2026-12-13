# Stage 1 - Orientation

Question: does the agent see soil moisture, frozen state and trafficability before scheduling?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Field status carries the live soil and the cached verdict.** `get_field_status` (`src/farmbench/tools/registry/observability.ts:500`) projects per-field soil and `trafficable: field.trafficable` (`src/farmbench/engine/observe-views.ts:1907,2742`), alongside water budget and per-zone detail.
- **The observation publishes trafficability.** `buildObservation` includes field trafficability in its field rows and the work-window block (`assessWorkWindow` via `workWindowAlerts`, `src/farmbench/engine/work-windows.ts`).
- **The machinery status is rich.** `get_machinery_status` publishes condition, fuel, mud hours, weather wear delta, freezing state and cold risk per machine (`src/farmbench/tools/registry/machinery.ts:655-848`).
- **Work windows are readable before committing.** `manage_work_windows` `read` accepts a `fieldId` to supply field trafficability (`src/farmbench/tools/registry/work-windows.ts`), and returns per-operation status, code, reasons and enabling tools (`src/farmbench/engine/work-windows.ts:189-297`).

## What is broken or missing

1. **Two trafficability truths are visible but not labelled.** The field row shows the cached `trafficable` boolean while the soil object is live; the agent cannot tell which gate a later action will use. `soilTrafficabilityReason` is not published as a named reason in the field row even though it is cheap to compute (MT-03).
2. **No wear/fuel attribution per order.** `mudWorkHours` and `weatherWearDeltaPct` are persisted on machines (`src/farmbench/engine/machinery.ts:301-330`) but not published by `get_machinery_status`, so the agent cannot see which pass was muddy or how much wear it cost (MT-08).
3. **No upcoming-fit forecast.** The weather forecast exists, but there is no projected trafficability for the next days, so scheduling must be reactive.

## Fixes

- Publish `trafficability: { trafficable, reason, source: 'live_soil' | 'cached' }` on each field row.
- Publish `mudWorkHours`, `weatherWearDeltaPct` and the last applied wear/fuel multiplier in `get_machinery_status`.
- Add a 3-7 day projected trafficability from the forecast water balance.
