# Stage 3 — Briefing mapping

## Question

Trace `zoneBriefingAlerts` to confirm the cause chain and severity survive into the observation.

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers` says `zoneBriefingAlerts` "adds zone alerts" to reports. `lat.md/tools.md#Observations` says `buildObservation` projects fields, work orders, alerts, deadlines, notices into one `Observation` and that the provider loop rebuilds this view per round. The source header of `realism/zone-observation.ts` states "observe.ts delegates its zone slices here" and "standard observations are byte-identical with this module present or absent."

## What works

`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts:36-48` maps every `ZoneAlert` from `buildZoneAlerts` into an `AlertObservation`:

- `id` copied verbatim (e.g. `ZONE_STRESS_ALERT:F-001:Z-01`).
- `kind: 'event'`.
- `message: [${type}] ${message} Cause: ${causeChain.join(' <- ')}` — the full ordered cause chain is **preserved textually**.
- severity remapped 1:1 in meaning: `critical → high`, `warn → medium`, `info → low`.

`src/farmbench/engine/observe.ts#buildObservation:935` calls `zoneBriefingAlerts(state)`, merges the result into `allAlerts` at `:936-973`, and publishes it as `alerts: [...allAlerts, ...cashFlowAlerts]` at `:1338`. The `--seed 1` stressed-state probe confirmed the observation contains exactly the four zone-alert ids:

```
PEN_HEALTH_ALERT:H-001:C-1, ZONE_STRESS_ALERT:F-001:Z-01,
WITHDRAWAL_ACTIVE:H-001, ZONE_COMPLETE:WO-A:Z-01
```

with message `[ZONE_STRESS_ALERT] Zone Z-01 on F-001 stressed (pest 0.8, disease 0.2, spray 0). Cause: zone Z-01 stress max=80% <- no zone scout on record; field scouting age applies <- sensor noise preserved; only sensor-covered zones tighten reads`.

Severity mapping was observed intact: `critical → high` for the stress and pen alerts, `medium` for withdrawal, `low` for zone complete.

## What is broken or missing for an AI agent

- **Structured `causeChain` is lost in the briefing path.** `AlertObservation` has no `causeChain` field; the array is serialized into one `message` string with ` <- ` as separator. The dedicated `get_zone_alerts` tool (`observability.ts#getZoneAlerts:873-913`) returns `ZoneAlert.rows` with a structured `causeChain: readonly string[]`, so the two surfaces disagree: a text-only agent reading `get_observation` gets a string it must parse, while a tool-calling agent can get structured links only by making a separate call.
- **The mapped severity vocabulary can mislead priority logic.** `buildZoneAlerts` uses `info|warn|critical`; `AlertObservation` uses `low|medium|high`; the dispatcher's `criticalAlertIds` (`runner/phase-controller.ts:74`) reads `criticalWakeAlerts()` directly, so the briefing's `high` is not the same token as the wake system's `critical`. An agent that acts on `severity === 'critical'` in the observation will never see one.
- **Cause chains are advisory-only.** No settlement path consumes a `causeChain` link; they are strings in a report. This is consistent with the docs but means the "cause chain" guarantee is informational, not decision-changing.

## Fix

1. Extend `AlertObservation` with `causeChain?: readonly string[]` and have `zoneBriefingAlerts` populate it, so the main observation carries the structured links.
2. Keep the original `severity` token (or add `zoneSeverity`) alongside the mapped value so wake/alert priority logic has one vocabulary.
3. Document in `lat.md/tools.md#Observations` that cause chains are advisory and that `get_zone_alerts` is the structured source.

## Evidence citations

`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts:36-48`; `src/farmbench/engine/observe.ts#buildObservation:935,936-973,1338`; `src/farmbench/engine/zone-observability.ts#ZoneAlert:406-417`; `src/farmbench/tools/registry/observability.ts#getZoneAlerts:873-913`; `--seed 1` probe fields: `BRIEF` lines, `observation alert ids`, `observation zone alert message sample`.
