# 01 — Orientation

## Question

Does the agent see flood risk, incident status, and at-risk equipment or cold stores?

## What works

- `get_observation` publishes `infrastructure.assetWatch`, which carries `floodExposed`, `floodProtected`, `floodProtectedThroughDay`, `floodLossPerDayCents` and `floodDeadlineDays` for machines, structures and infrastructure assets. `infrastructure.structures` also publishes `coldStore` and `floodProtected` (`src/farmbench/engine/observe-views.ts#projectAssetWatch`, `src/farmbench/engine/observe.ts#Observation`).
- The observation `externalities` block publishes `incidents` and `floodProtected` counts, and `alerts` folds in `incidentAlerts`, whose `enablingTool` is `respond_to_incident` and whose `remainingActions` are the action ids (`src/farmbench/engine/emergency-response.ts#incidentAlerts`, `src/farmbench/engine/observe-views.ts`).
- `get_incident_status` returns raw incident records, alerts and `containmentPct`; `get_events` returns active events and `stage`; `get_weather_forecast` returns weather. The documents' intended orientation model is described in `lat.md/runner-scripts.md` and `lat.md/tool-domains.md`.

## What is broken or missing for an AI agent

- **No flood forecast derived from weather.** `CALIBRATED_EXTREMES.major_flood` declares “over 48-hour inundation” but has no live trigger (`src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`). A flood can appear without any precipitation warning; the event is seeded by an annual probability roll, not by rain.
- **`get_extreme_outlook` schema rejects its own declared arguments.** Calling `get_extreme_outlook` with `{ eventId: 'major_flood', includeDeclaredTrigger: true }` returned `VALIDATION_ERROR` with `must NOT have additional properties` in the runtime probe. The handler reads both arguments (`src/farmbench/tools/registry/events.ts#eventsToolEntries`), but they are absent from the provider arg table (`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`). The published description only mentions the heat dome.
- **Protection visibility ignores the horizon.** `projectAssetWatch` sets `floodExposed` from the raw boolean flag, not with `floodProtectionActive`, so a stale protection stamp still presents as protected (`floodExposed: false`). This affects machines, structures and infrastructure assets.
- **Cold stores are only flower coolers.** `StructureState.coldStore` is set only by `flowerCoolerStructureTemplate`; other cold-chain assets (milk bulk tank, produce storage) are not represented as `coldStore` structures. The feature described as “cold stores” is therefore a one-structure feasibility seam.
- **Incident detail lacks the asset target list.** The incident card gives the remaining action ids and costs but no targetable asset ids; the response schema's `assetIds` is both undocumented in the alert and rejected by the argument gate.

## Evidence

- Runtime probe (`/tmp/quick_obs.ts`): `get_observation` had `infrastructure.assetWatch`, `infrastructure.machines`, `infrastructure.structures`; `has coldStore true`, `has floodExposed true`, `has floodProtected true`; `externalities` included `incidents` and `floodProtected`.
- Runtime probe (`/tmp/flood_probe4.ts`): seed 15, day 248 flood produced an `open` incident in `get_observation` with `remainingActions: ['move_machinery','sandbag','pump']`, `deadlineDay: 250`, `lossPerDayCents: 22000`, and `infrastructure.assetWatch` surfaced flood exposure.
- Runtime probe (`/tmp/quick_checks.ts`): `get_extreme_outlook` with `eventId`/`includeDeclaredTrigger` was rejected.

## Fixes

See F-07 (extreme outlook schema), F-03 (weather-derived flood trigger), F-06 (protection horizon in observation), and F-09 (cold-store coverage) in [findings-and-fixes.md](findings-and-fixes.md).

