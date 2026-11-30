# Stage 1 — Orientation

**Verdict: Functional, but the dedicated read drops alert detail.**

## Design intent

`lat.md/weather.md#Work windows` promises morning reads of smoke index, lightning probability and allowable tasks; `lat.md/tool-catalog.md#Observation and memory` lists observation tools.

## What works

- [source-verified] `assessWorkWindow` (`engine/work-windows.ts:124-202`) returns spray/harvest/outdoor verdicts with codes `OK`, `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`, `TRAFFICABILITY` and an `enablingTool`.
- [source-verified] `workWindowAlerts` (`:247-282`) emits high-severity notices with message, severity and enabling tool; `buildObservation` consumes them (`observe-views.ts:1196`).
- [source-verified] `get_field_status` and the `manage_work_windows` read tool accept a `fieldId` for field trafficability (`tools/registry/work-windows.ts:18-56`).

## What is broken or missing for the agent

- [source-verified] `tools/registry/work-windows.ts:56` returns `alerts: workWindowAlerts(state).map((a) => a.id)`, discarding message/severity/enablingTool (L6). The full detail is only in `get_observation`.
- [source-verified] `manage_work_windows` is absent from `lat.md/tool-catalog.md` (present in `lat.md/weather.md:53`), so a catalog-following agent may not discover it (L7).
- [source-verified] `runner/play.ts:67` calls `buildObservation(state)` without the session seed held by `startPlayDay` (`:59-61`), so human-play briefings show neutral smoke/lightning (L7).

## How to fix

- Return full alert objects from the work-window tool; add the tool to the catalog doc; thread the session seed into `buildObservation` in `play.ts:67`.

## Renewal (current source)

Stage is functional but low-detail: `assessWorkWindow` and `workWindowAlerts` are live and consumed by `buildObservation`, but the dedicated tool returns only alert ids and the human-play briefing is seedless (F5).
