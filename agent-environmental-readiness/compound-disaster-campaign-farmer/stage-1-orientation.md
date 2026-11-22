# Stage 1 — Orientation

The persona's first question: can the agent see the scheduled campaign and its stages before they land? **Only the generic reads work; the campaign itself is invisible.** Field, weather, climate-regime, event, and incident reads are live, but no tool or observation field exposes a compound-disaster campaign id, its scheduled stage windows, or an active-stage list.

## What works

- Field state is readable. `get_field_status` is registered in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:94`, and `get_fields` in `src/farmbench/tools/registry/observe.ts#observeToolEntries:278`; `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) carries field soil water/temp/trafficability and stand stage. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/tools#Observations]]
- Weather and forecasts are live: `get_weather_forecast` (`registry/observe.ts:412-475`) and the consolidated work-window read from `src/farmbench/engine/work-windows.ts#assessWorkWindow` ([[lat.md/weather#Work windows]]).
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1617-1640`) reports the active multi-year regime, bounded history, last update, and catalog definition. [[lat.md/weather#Climate regimes]]
- Events are observable: `get_events` / `get_events_summary` (`src/farmbench/tools/registry/events.ts#eventsToolEntries:18-88`) return staged event records with objective magnitude via `summarizeEventBreadth` (`src/farmbench/engine/events-breadth.ts:139-160`); `buildObservation` promotes active events to alerts (`observe.ts:881-891`) and lists same-day events (`:1023-1039`). [[lat.md/events-markets#Events]]
- Incident state is observable: `get_incident_status` (`registry/emergency-response.ts:70-87`) reports open incidents and containment rate, and `incidentAlerts(state)` is folded into `buildObservation` (`observe.ts:113,943`). [[lat.md/tool-catalog#Info, compliance, and systems]]

## What is broken or missing for an AI agent

- **F-01/F-03 — no campaign orientation surface.** `COMPOUND_DISASTER_CAMPAIGNS` (`src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS:1002-1064`), `compoundDisasterSchedule` (`:1067-1097`), and `activeCompoundDisasters` (`:1100-1111`) are never called outside `weather.ts`. Nothing persists a campaign id, start day, or stage windows into `FarmState`, and `buildObservation` has no campaign/disaster branch. There is literally nothing for an orientation tool to return. [[lat.md/weather#Climate regimes]]
- **`get_climate` is the wrong seam.** It reports the climate regime, not hazard scheduling (`advanced-systems.ts:1617-1640`), so an agent cannot learn that a wind/hail/flood campaign is pending even in principle.
- **Events are presented as independent facts.** `summarizeEventBreadth` (`events-breadth.ts:139-160`) emits one row per catalog event with stage/magnitude; it never groups rows into a campaign or indicates that two hazards overlap. [[lat.md/events-markets#Event magnitude and breadth]]
- **Incident alerts are agent-declared, not hazard-derived.** `incidentAlerts` (`src/farmbench/engine/emergency-response.ts:308-325`) only reads `extendedSystems.incidents`; when a hail or flood event fires, no incident is auto-opened, so orientation shows no playbook task tied to the hazard.

## How to fix

1. Persist an optional campaign schedule on the climate/extended-system seam (campaign id, start day, per-step windows/severity) written by the climate Night tick; expose it through `get_climate` and a new `get_disaster_campaign`/`active_disasters` read tool.
2. Add `campaignAlerts()` to `buildObservation` (`observe.ts:936-972`) with `enablingTool` pointing at the playbook/replant tools, so upcoming and active stages appear before the season is lost.
3. Extend `FieldObservation` and `get_events_summary` rows with `campaignId` / `activeStage` / `compoundFactor` so overlapping hazards are presented as one event, not independent rows.

## Evidence

Source-verified across `weather.ts:974-1111`; `observe.ts:113,881-891,936-972,1023-1039`; `advanced-systems.ts:1617-1640`; `registry/events.ts:18-88`; `registry/observability.ts:94`; `events-breadth.ts:139-160`; `registry.ts:121,155,180`; `registry/emergency-response.ts:70-87`. Runtime seeded probe unavailable (environment EIO); see folder README.

Cross-links: [stage 2 — schedule](stage-2-schedule.md) · [findings](findings-and-fixes.md)
