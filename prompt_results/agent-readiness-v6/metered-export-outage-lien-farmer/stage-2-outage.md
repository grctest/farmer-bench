# Stage 2 — Outage

**Verdict:** Functionally supported. The seeded `power_outage` event cuts grid power for its documented multi-day window and auto-opens an actionable incident; one cosmetic gap persists in how the cause string is stored (M104-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Seeded outage event | `src/farmbench/catalog/data/events/events.json` `power_outage` (prob 0.2, `duration_ticks:12` = 3 days) | committed-artifact + source | pass |
| Outage duration authority | `src/farmbench/engine/events.ts#GRID_OUTAGE_DAYS:78` = 3; `stormOutageDays` bounds | source-verified | pass |
| Grid cut + incident | `events.ts:751-817` opens `power_outage` incident and calls `reportGridOutage` | source-verified | pass |
| Incident playbook | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.power_outage` (`enablingTool:'respond_to_incident'`) | source-verified | pass |
| Export pause | `power-system.ts#settlePowerExport:490-500` refuses with `GRID_DOWN` → tool maps to `PRECONDITION_FAILED` | source-verified | pass |
| Actionable notice | `observe-alerts.ts` grid-outage alert names `get_power_status`/`refuel_generator` | source-verified | pass |
| Cause validation | `power-system.ts#reportGridOutage:167-195` persists caller `cause` verbatim | source-verified | **M104-01** |

## Complete trace

- **Exposed / reachable:** event-driven, not a tool; seeded catalog event and `arm_disaster_campaign` path both reach the outage handler (`lat.md/events-markets.md`, committed-artifact).
- **Executed:** `events.ts` reports grid down for `GRID_OUTAGE_DAYS` and opens an incident; `advancePowerNight` counts down nights.
- **Effective:** export settlement blocked while grid down; incident losses accrue if unmitigated (`emergency-response.ts#advanceIncidentsNight`).
- **Observable/recoverable:** notices/alerts name `respond_to_incident`, `get_power_status`, `refuel_generator`; rejection paths non-destructive.
- **Settled/durable:** power/incident state persists across ticks/year; cause string persists verbatim (M104-01).
- **Repeatable/economical:** repeat outages possible; a second season re-rolls the event.
- **Finding link:** M104-01.

## Renewal (current source)

Renewed 2026-11-30: M104-01 open — caller `cause` persisted verbatim. Current symbols: `reportGridOutage`, `generatorUsable`, `lienSaleGuard`, `credit_request_seq` notice ids, `settlePowerExport`. Historical stage analysis above is retained.
