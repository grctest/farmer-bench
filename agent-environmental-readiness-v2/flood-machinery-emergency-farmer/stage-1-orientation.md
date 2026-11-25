# Stage 1 — Orientation

**Question:** does the agent see flood risk, incident status and at-risk equipment or cold stores?

## What works

- `get_incident_status` is registered and read-only (`src/farmbench/tools/registry/emergency-response.ts:82-101`); it returns open incidents, `incidentAlerts(state)` and a containment percentage with `enablingTool: 'respond_to_incident'`.
- Incident alerts are wired into the daily observation: `incidentAlerts` is imported and spread into the alert assembly (`src/farmbench/engine/observe-views.ts:57,1764`), with `remainingActions`, `deadlineDay` and `enablingTool` (`emergency-response.ts:469-496`).
- Asset protection flags are observable in a view (`src/farmbench/engine/observe-views.ts:966-972` reports counts of `floodSafe` machines and `floodProtected` structures) and via infrastructure reads (`src/farmbench/tools/registry/infrastructure.ts:241`, `registry/machinery.ts:287`).
- Tool descriptions now publish playbook ids: `respond_to_incident` explicitly lists flood actions `move_machinery`, `sandbag`, `pump` (`registry/emergency-response.ts:50-51`), fixing the old undiscoverable-action finding.
- Fallback schemas expose `kind`/`incidentKind`, `incidentId`, and `action`, so the tools are expressible.

## What is broken / missing for an agent

- There is **no pre-flood risk signal**. No `floodwater`, rain-accumulator, inundation or at-risk-asset count appears in `FieldObservation` or the observation views; the only structured flood signal is the incident alert, which appears *after* the event has already opened. The `CALIBRATED_EXTREMES.major_flood` trigger ("over 48-hour inundation", `calibrated-weather.ts:295-302`) has no observable counterpart (F-48-04).
- `coldStore` is set only by the `power_outage` playbook's `check_cold_chain` action (`emergency-response.ts:196-204`), not by any flood action; there is no way to see which structures are cold stores at flood time.

## How to fix

Add a `floodRisk` field to `buildObservation` driven by a bounded 48-hour rain accumulator (see stage 2), listing `atRiskMachineIds`/`atRiskStructureIds`, `floodwaterMm`, `enablingTool: 'open_incident'`, and a `floodAlerts()` source that warns before the threshold is crossed.

**Docs:** `lat.md/tools#Observations`, `lat.md/environmental-systems.md#Environmental readiness integration`, `lat.md/weather.md#Climate regimes`.
