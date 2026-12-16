# Stage 2 - Outage

Goal: the seeded `power_outage` event cuts grid power for its documented multi-day window, pauses export and reports an actionable incident.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `report_grid_outage`, `get_power_status` in the power tool group; the event itself is catalog-driven | committed-artifact |
| Reachable | pass | grid outage event has a non-zero annual probability (0.20) | committed-artifact |
| Executed | pass | `reportGridOutage` sets `gridUp: false`; `advancePowerNight` burns fuel and carries the outage | committed-artifact |
| Effective | pass | `settlePowerExport` refuses with `GRID_DOWN`; `pausedAutomationAssetsForState` names paused automation | source-verified (refusal) |
| Observable / recoverable | pass | exhaustion notice on the Night the reserve empties; paused list published | committed-artifact |
| Settled / durable | pass | outage state persists across nights | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/power-system.ts#reportGridOutage`, `#advancePowerNight`, `#reportStormGridOutage`; `src/farmbench/engine/automation-assets.ts#pausedAutomationAssetsForState`.

## Findings

None.
