# Stage 1 - Orientation: can the agent see flood risk, incident status and at-risk assets?

## What works (source-verified)

- `get_incident_status` (`src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`,
  order 95.3, phase `*`, read-only) returns every incident, `incidentAlerts` (kind, status,
  remaining actions, deadline day, enabling tool `respond_to_incident`) and a farm-wide
  containment percentage. It reads the same `state.extendedSystems.incidents` the engine writes.
- `get_observation` folds `incidentAlerts(state)` into its alert list and publishes an
  `incidents` view with status, remaining actions, deadline, daily loss and a response score, plus
  a `floodProtected` count of machines/structures
  (`src/farmbench/engine/observe-views.ts`, composed with `incidentAlerts` at the observation tail).
- Event orientation exists: `get_events` (raw records, `action=summary` staged summaries) and
  `get_events_summary` use `eventStage`/`summarizeEventBreadth`
  (`src/farmbench/tools/registry/events.ts#eventsToolEntries`,
  `src/farmbench/engine/events-breadth.ts#summarizeEventBreadth`). Watch/warning notices for the
  next seeded events are emitted by `stagedEventNotices`
  (`src/farmbench/engine/events.ts#stagedEventNotices`) through `nextScheduledEvent`.
- Static parcel exposure is readable: a catalog `flood_risk` parcel surfaces `floodRisk: true` with
  a note in `get_field_status` and land auctions
  (`src/farmbench/tools/registry/observability.ts`, `land-auctions.ts`).

## What is broken or missing

- **No live flood forecast an agent can act on.** The watch/warning notices are notices only;
  `protect_flood_assets` checks `state.events` (an active or armed event), not the staged notice
  (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`). The lead for a
  flood is one day (`leadTicks = max(4, ceil(duration_ticks*0.25))` with `duration_ticks = 12`).
- **No cold-store exposure view.** `coldStore` is only ever written by the power-outage playbook
  action (`src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`), so the agent
  cannot see which structures are actually cold stores or what contents are at risk.
- **No "losses remaining" readout.** After four unmitigated postings the loss stream silently
  stops (`MAX_UNMITIGATED_LOSSES` in `advanceIncidentsNight`); neither the alert nor
  `get_incident_status` says so.
- Incident severity in `get_incident_status` is always `high` from `incidentAlerts`, even though
  the event descriptor carried a real severity.

## How to fix

1. Feed staged flood notices into `protect_flood_assets` (treat a watch/warning notice id for
   `flood` as a forecast window) or publish a `floodForecast` observation field with the
   scheduled onset and let the tool read it.
2. Stamp `coldStore` at structure construction/catalog time and publish a cold-store inventory
   view with contents value; drop the `check_cold_chain` redefinition of every structure.
3. Add `lossesRemaining` (and the cap) to `incidentAlerts` and `get_incident_status`, or remove
   the cap (see FME-01).
4. Report the descriptor severity in `incidentAlerts` instead of a constant.
