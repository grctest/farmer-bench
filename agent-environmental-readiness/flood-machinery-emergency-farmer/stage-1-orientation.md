# Stage 1 — Orientation

Before acting, the agent needs to see flood risk, current incident status, and which equipment or cold stores are at risk. The read surface is partly healthy — active events, incident alerts, machinery status, and incident records are all reachable — but there is **no flood-risk view, no floodwater/inundation readout, and no at-risk-asset or cold-store exposure view**. The agent can see that a "Flash flood" event fired and that an incident is open; it cannot see rising water, which machines are threatened, or what a cold store needs.

## What works

- `buildObservation` merges active events into `alerts` with the event's own name and severity: `state.events` filtered by `startTick <= clock.ticks && expiresAtTick >= clock.ticks` becomes `event:<id>` alerts (`src/farmbench/engine/observe.ts:881-892`). A flood event therefore surfaces as a high-severity `Flash flood` alert. [[lat.md/tools#Observations]]
- `incidentAlerts(state)` is imported at `observe.ts:113` and merged into the observation alert list at `:943`. It returns high-severity alerts for every `open` or `escalated` incident (`src/farmbench/engine/emergency-response.ts#incidentAlerts:308-325`). [[lat.md/tool-catalog#Info, compliance, and systems]]
- `get_incident_status` is a registered `*` read-only tool returning the raw `incidents` array, an alert count, and `containmentPct` (`src/farmbench/tools/registry/emergency-response.ts:68-87`). The tool is in the canonical registry (`src/farmbench/tools/registry.ts:30,155`).
- `get_machinery_status` is registered (`src/farmbench/tools/registry/machinery.ts:148`), so machine condition/resale is observable; `get_field_status` exposes `trafficable`, which the agronomy tick flips to false during a flood event. [[lat.md/machinery-labor#Machinery wear]]
- Notice stream surfaces `INCIDENT_FLOOD` and `EVENT_FLOOD` notices: `openIncident` writes `INCIDENT_<kind>` (`emergency-response.ts:158-165`), `createEventSystem` writes `EVENT_<eventId>` (`src/farmbench/engine/events.ts:227-236`). `buildObservation` caps notices but preserves recent ones (`observe.ts:1000-1016`).

## What is broken or missing for an AI agent

- **No flood risk or rising-water view.** There is no `floodwaterMm`, `inundationDepthMm`, `rainMmLast48h`, or flood forecast field anywhere in `FieldObservation` or `buildObservation`. The only flood signal is the already-fired event alert — the agent cannot anticipate or measure water. `CALIBRATED_EXTREMES.major_flood` declares a `trigger: 'over 48-hour inundation'` (`src/farmbench/engine/calibrated-weather.ts:244-253`), but no accumulator or state field backs it (F-03/F-04).
- **No at-risk-asset or cold-store exposure.** `MachineState` (`src/farmbench/engine/state/land-state.ts:28-60`) has `condition`, `outOfService`, and resale fields but no location, elevation, or "high ground" flag; `StructureState` (`src/farmbench/engine/state/storage-state.ts:9-24`) has `condition`/`resaleValueCents` but no cold-store role or flood-protection state. There is no `coldStore` concept in source at all. The persona's "sandbag stores" maps to a generic `sandbag critical openings` action (`emergency-response.ts:36`) that protects nothing specific.
- **Incident alerts carry no `enablingTool`.** `incidentAlerts` returns only `id`, `kind`, `message`, `severity` (`emergency-response.ts:308-325`), unlike work-order alerts that name `activate_work_order` (`observe.ts:906-917`). The agent sees "Flood (open)" but is not told `open_incident` / `respond_to_incident`.
- Event alerts use the catalog name only (`observe.ts:886-892`); `summarizeEventBreadth` (`src/farmbench/engine/events-breadth.ts:139-160`) supplies stage/magnitude to the events tool, but `EVENT_MAGNITUDES.flood` (`:23`) is never applied to a flood loss (F-04).

## How to fix

- Add a bounded flood/inundation seam (per-field or per-yard) fed by `weatherForRunDay` and a 48-hour rain accumulator; expose `floodwaterMm`, `rainMmLast48h`, `floodStage`, and `floodRiskNext48h` in `FieldObservation` (`observe.ts:172-187`) and `buildObservation`.
- Add `location`/`elevation`/`floodExposure` to `MachineState` and `coldStore`/`floodProtected` to `StructureState`, and surface at-risk asset ids plus `enablingTool:'open_incident'` / `'respond_to_incident'` in a new `floodAlerts()` source in `buildObservation`.
- Include the playbook's remaining action ids in `incidentAlerts` messages so orientation doubles as response discovery (see F-06).

## Evidence

Source-verified: `observe.ts:113,881-892,943,1000-1016`; `emergency-response.ts:158-165,308-325`; `events.ts:227-236`; `registry/emergency-response.ts:68-87`; `registry.ts:30,155`; `registry/machinery.ts:148`; `land-state.ts:28-60`; `storage-state.ts:9-24`; `calibrated-weather.ts:244-253`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
