# Stage 1 — Orientation

Question: does the agent see flood risk, incident status and at-risk equipment/cold stores?

## Design intent

`lat.md/tool-catalog.md#Info, compliance, and systems` lists emergency-response tools in the operations domain; `lat.md/weather.md#Climate regimes` exposes regime and extreme-pack state.

## What works (source-verified)

- `src/farmbench/engine/observe.ts#buildObservation` publishes `externalities.incidents[]` with `id`, `kind`, `status`, `remainingActions`, `deadlineDay`, `lossPerDayCents` and optional `responseScore` (`:2032-2040`), plus `floodProtected: {machines, structures}` (`:2041-2044`) and `structures[].floodProtected` (`:1955-1963`).
- `src/farmbench/tools/registry/emergency-response.ts` registers `open_incident` (`:22`), `respond_to_incident` (`:46`) and `get_incident_status` (`:84`); fallback schemas include `incidentKind`, `incidentId`, `action` and `kind` (`input-schema-fallbacks.json`).
- `get_climate` (via `advancedSystemsToolEntries`, `lat.md/weather.md#Climate regimes`) exposes the active regime and `enabledExtremePack`; event notices carry `EVENT_FLOOD` and `INCIDENT_FLOOD_OPENED` codes (`events.ts:520-529,561-579`).
- `infrastructure.assets` expose condition/failure state through observability (`lat.md/land-water.md#Drainage`), and `get_field_status` exposes flood-driven trafficability (`agronomy.ts:966-970`).

## What is broken / missing for an AI agent

- There is no observation field identifying **cold stores**: `coldStore` is declared on `StructureState` (`emergency-response.ts:20-25`) and stamped by `applyPlaybookAssetEffect` (`:196-205`) but appears in no observation block and no damage path (grep across `engine/` and `tools/` finds only the declaration and that stamp). An agent cannot see which structures are cold stores or whether they are at risk.
- `floodProtected` counts are aggregate; no per-asset id list is published in observation, so triage must rely on `get_incident_status` result data or the structure rows' boolean.

## How to fix

- Publish `coldStore: true` per structure in `infrastructure.structures` and add `atRiskAssetIds` to the incident observation block.
- Add a per-asset `floodProtected` id list rather than only counts.
