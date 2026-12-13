# Stage 2 - Outage

A seeded `power_outage` event must cut grid power for its documented multi-day window, pause export, and report an actionable incident.

## Trace

- **Exposed.** The `events` tick system resolves catalogued hazards; `report_emergency` also accepts `power_outage` as an incident kind (`src/farmbench/tools/registry/emergency-response.ts`).
- **Reachable.** On a triggered outage event (`GRID_OUTAGE_EVENT_IDS` includes `power_outage` and storm ids), the event system calls `reportStormGridOutage` for storms or `reportGridOutage(base, stormOutageDays('storm',severity) ?? GRID_OUTAGE_DAYS, event.eventId)` for `power_outage`. `GRID_OUTAGE_DAYS` is 3 and `MAX_OUTAGE_DAYS` is 30.
- **Executed.** `reportGridOutage` sets `gridUp:false`, `outageDaysRemaining`, and persists the normalized cause; it refuses a second report (`ALREADY_OUT`) unless extending. The same event pass calls `openIncident('power_outage', ...)` with a deadline and appends `INCIDENT_POWER_OUTAGE_OPENED` plus `STORM_GRID_OUTAGE` notices naming `refuel_generator` and the transfer-switch asset.
- **Effective.** `settlePowerExport` refuses while `!gridUp` with `GRID_DOWN` (mapped by the tool to `PRECONDITION_FAILED`, `enablingTool: get_power_status`); the meter balance is left intact. `powerAvailable` drops automation and herd-work cold chain while backup cannot carry load (see stage 3). `advancePowerNight` runs on the scheduler Night pass, decrements the window, clears the cause at zero and restores `gridUp`.
- **Observable.** `get_power_status` and the outage notices disclose remaining days, cause and enabling tools; the incident is answered with `respond_to_incident`.
- **Settled.** No export cash posts during the outage. A separate seeded baseline roll (`GRID_OUTAGE_ANNUAL_PROBABILITY`) can also report a 3-day outage with a `GRID_OUTAGE_REPORTED` notice.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Event | events tick | `createEventSystem` | `reportGridOutage` | event phase tick | `power.gridUp`, `outageDaysRemaining`, `cause` | `STORM_GRID_OUTAGE` | [[src/farmbench/engine/events.ts]] | source-verified |
| Incident | `respond_to_incident` | `openIncident` | incident record | - | `incidents` | `INCIDENT_POWER_OUTAGE_OPENED` | [[src/farmbench/engine/emergency-response.ts]] | source-verified |
| Export pause | `sell_power_export` | `settlePowerExport` | none | - | meter intact | `PRECONDITION_FAILED` | [[src/farmbench/engine/power-system.ts#settlePowerExport]] | source-verified |
| Countdown | - | `advancePowerNight` | decrement, fuel burn | `runNightAutomations` | `outageDaysRemaining`, `gridUp` | `OUTAGE_FUEL_EXHAUSTED` | [[src/farmbench/engine/power-system.ts#advancePowerNight]] | source-verified |

## Findings in this stage

- **MEX-02 (Low):** the export meter still accrues during an outage because `creditPowerExportMeter` ignores `power.gridUp`; cash is correctly blocked, but the post-outage settlement pays kWh that could not have been exported.

## Result

**Fully functional for the cash gate, Low drift for metering.** Export settlement is paused and the incident is actionable; meter accrual is not paused. Not runtime-probed.
