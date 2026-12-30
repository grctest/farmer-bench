# Stage 2 — Outage

## Scope

The seeded `power_outage` event cuts grid power for its documented multi-day window, pauses export, and reports an actionable incident.

## Run parameters

Seed `mex104-lien-2026`, ruleset `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed (`source-verified` only).

## Gate outcomes

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `power_outage` is in the catalog (`annual_probability: 0.20`, `duration_ticks: 12`, severity `medium`) and in `GRID_OUTAGE_EVENT_IDS`; `events.ts` also rolls an independent seeded background outage (`GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25`, `GRID_OUTAGE_DAYS = 3`). `report_grid_outage` is a public tool (phase `*`, 1–30 nights). |
| Reachable | PASS | Event trigger path: `createEventSystem` → `reportGridOutage(base, stormOutageDays('storm', severity) ?? GRID_OUTAGE_DAYS, 'power_outage')`. `eventSeverityMagnitude(medium)=0.7` → `stormOutageDays('storm',0.7)=3` nights; matches `duration_ticks/4`. |
| Executed | PASS | `reportGridOutage` sets `gridUp:false`, `outageDaysRemaining`, `cause`, resets receipt counters; `openIncident('power_outage')` records the incident; `advancePowerNight` counts down each Night. |
| Effective (grid cut) | PASS | `powerAvailable` false without a usable generator; automation rules skip with `power_unavailable`; `STORM_GRID_OUTAGE` notice emitted. |
| Effective (export paused) | PARTIAL | `settlePowerExport` returns `GRID_DOWN` (tool maps to `PRECONDITION_FAILED`, enabling `get_power_status`); `powerExportQuoteCents` sets `creditCents: 0` while `gridDown`; `creditPowerExportMeter` no-ops while `gridUp === false`. However, because `settleEnergyContracts` credits the whole season once at day 365, an outage outside day 365 never touches export revenue, and an outage on day 365 discards the year's export share instead of deferring it (MEX-05). |
| Observable and recoverable | PARTIAL | Observation alert `power:outage` (`enablingTool: get_power_status`), deadlines `power_outage_end` and `generator_refuel`, `OUTAGE_FUEL_EXHAUSTED` notice (`refuel_generator`), incident alert `incident:<id>` (`respond_to_incident`). But the incident's `start_generator` action is cost-only and does not restore power (MEX-07). |
| Settled and durable | PASS | Outage counters and `lastOutage` receipt persist on `extendedSystems.power`; `applyPowerAvailabilityBucket` and the parity invariant keep the opt-in NAV bucket consistent. |
| Repeatable and economical | PASS | Background roll and catalog event can both fire in a season; a new outage after one ends is accepted (`ALREADY_OUT` only when still down). |

## Evidence matrix

| Claim | Public tool / action | Registry & availability | Handler | Engine mutation | Night caller | Persisted state | Observation | Ledger / NAV | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Catalog `power_outage` event exists | — | `catalog/data/events/events.json` | — | — | `createEventSystem` | `state.events` | `get_events` | — | source-verified |
| Event cuts grid for 3 nights | — | `GRID_OUTAGE_EVENT_IDS` | — | `reportGridOutage(... stormOutageDays('storm', 0.7) = 3 ...)` | `createEventSystem` | `power.gridUp=false`, `outageDaysRemaining=3`, `cause='power_outage'` | notice `STORM_GRID_OUTAGE` | — | source-verified |
| Incident opens with playbook | `respond_to_incident` | `emergency-response.ts` | `openIncident` / `respondToIncident` | incident record `kind:'power_outage'`, `deadlineDays:1`, `lossPerDayCents:12_000` | — | `extendedSystems.incidents` | `incidentAlerts` → observation | response costs `repairs` debit / `cash` credit | source-verified |
| Export refused during outage | `sell_power_export`, `settle_power_export` | `diversification.ts` | `settlePowerExportTool` | `settlePowerExport` → `GRID_DOWN` | — | meter preserved | `data.enablingTool: get_power_status` | no posting | source-verified |
| Meter does not accrue while down | — | — | `creditPowerExportMeter` | early return when `!power.gridUp` | `settleEnergyContracts` (manual + `settleEnergyAtYearEndNight`) | `exportMeterKwh` unchanged | `energyExport` slice | NAV receivable 0 (`quote.creditCents = 0`) | source-verified |
| Outage export share lost at day 365 | `settle_energy_contracts` | `diversification.ts` | — | `settleEnergyContracts` marks site settled; `creditPowerExportMeter` drops `exportKwh` when grid down | `settleEnergyAtYearEndNight` | site `lastSettledYearIndex` set, meter not credited | `get_enterprise_status.energySiteStatus` | export revenue lost for the year | source-verified (MEX-05) |
| Incident `start_generator` restores nothing | `respond_to_incident` | `emergency-response.ts` | `respondToIncident` | `applyPlaybookAssetEffect` only handles `replant_squeeze` | — | incident action recorded, `power.gridUp` still false | `powerAvailability` still false | 1,800c charge | source-verified (MEX-07) |
| Background roll | — | `GRID_OUTAGE_ANNUAL_PROBABILITY 0.25` | — | `reportGridOutage(next, GRID_OUTAGE_DAYS)` | `createEventSystem.run` | power seam | `GRID_OUTAGE_REPORTED` notice | — | source-verified |
| Public outage trigger | `report_grid_outage` | `operations.ts` order 79, phase `*` | `reportGridOutage(state, days, cause, extend)` | validated 1–30 nights, cause normalised to known set | — | power seam | — | — | source-verified |

## Stage findings

- **MEX-05 (Medium)**: the outage pauses export only on the literal settlement day; the year's export share is dropped (not deferred) when `settleEnergyContracts` runs during an outage.
- **MEX-07 (Medium)**: `respond_to_incident` playbook action `start_generator` charges cash and marks containment without changing power state.
- Note: the `STORM_GRID_OUTAGE` notice text is storm-specific for the non-storm `power_outage` event.

## Outcome

**Partial** — grid cut, incident, alert and export gate work; the incident recovery action and outage-day export accounting do not.

