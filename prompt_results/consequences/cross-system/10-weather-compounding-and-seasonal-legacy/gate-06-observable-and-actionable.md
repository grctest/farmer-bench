# Gate 6 — Observable and actionable

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** do `buildObservation`, forecast intervals, work-window alerts and notices disclose cause, affected ids, deadline and the enabling tool before irreversible loss?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `get_observation`, `get_notices`, `get_events`, `get_weather_forecast`, `get_work_windows`, `get_drainage_status`, `get_drainage_risk`, `get_soil_report`, `get_crop_guide`, `get_herd_status`, `manage_work_windows`. |
| Registration / availability predicate | Reads visible; `manage_work_windows` optional seam; `get_soil_report` always visible. |
| Handler | `tools/registry/observe.ts#observeToolEntries`; `tools/registry/work-windows.ts#workWindowToolEntries`; `tools/registry/infrastructure.ts`. |
| Engine mutation | Observation is read-only; forecast never mutates state. |
| Scheduler / Night caller | `work-windows.ts#advanceWorkWindowNight` caches the upcoming day; event notices emitted in `events.ts`; agronomy pushes tile/pipe/root-frost notices. |
| Persisted state | `state.notices[]`, `state.events[]`, `state.fields[].drainage/soil/cropStand`, `state.extendedSystems.workWindow`. |
| Observation / alert | `observe.ts#buildObservation` (5509) merges alerts/notices/deadlines; `observe-alerts.ts#noticeEnablingTool` (5929) maps codes; `#namedDeadlines` (780); `#deepCompactionCarryoverAlerts` (3135); `#workWindowAlerts` (374). |
| Recovery action | Every alert carries an `enablingTool` that resolves through `enabling-tool-integrity.ts` (or is `undefined` when none is mapped). |
| Buyer / disposal gate | Readout only. |
| Ledger / NAV settlement | Readout only; observation basis labels forecast vs persisted (`ObservationBasis`, `ADVISORY_PROJECTION_BASIS`, `FORECAST_BASIS`). |
| Exact source symbols | `observe.ts#buildObservation`, `#observationDelta` (6598); `observe-alerts.ts#noticeEnablingTool` (5929), `#namedDeadlines` (780), `#deepCompactionCarryoverAlerts` (3135), `#deepCompactionCarryover` ordering; `work-windows.ts#assessWorkWindow` (189), `#workWindowGate` (304), `#workWindowAlerts` (374); `weather.ts#forecastWeatherWithConfidence` (757), `#forecastIntervalCoverage` (1898); `events.ts#createEventSystem`; `agronomy-field-weather.ts` notices. |
| Evidence class | **source-verified**. |

## Earliest actionable observation per hazard

| Hazard | Earliest signal | `enablingTool` | Deadline / cost disclosed |
|---|---|---|---|
| Heat wave / heat dome | `get_extreme_outlook` (declared trigger + live band) and `EVENT_HEAT_DOME` notice; herd `heatDanger` observation | `get_extreme_outlook` returns the band; notice has no structured tool (**F-06**), incident notice names `respond_to_incident` in prose | Event expiry tick; dome midpoint band |
| Flood | New event notice + `INCIDENT_FLOOD_OPENED`; `soil:wfps` alert once wfps > onset | `get_drainage_risk` for the wfps alert; notice/incident lack structured tool (**F-06**) | incident `deadlineTick=expiresAtTick` |
| Hail swath | Event notice + per-field `hailDamagePct` telemetry; `get_field_status` band | `get_field_status` (read); notice lacks structured tool (**F-06**) | event expiry |
| Frost | `get_weather_forecast` p10/p90 band, `get_freeze_status`, `arm_frost_protection`, frost harvest gate warning | `manage_water_ops` (frost arm), harvest gate client-side | harvest gate warns before commit; override echoes risk |
| Tile blowout | `drainage:blowout:<field>` alert (`repair_tile`) and `TILE_BLOWOUT` notice | alert → `repair_tile`; notice lacks structured tool (**F-05**) | alert names 15% drainage and repair |
| Pipe burst | `BURST_PIPE` notice with `enablingTool: repair_burst_pipe`; `PIPE_BURST_ACTIVE` gate | `repair_burst_pipe` | `65,000c`, `21`-day irrigation window |
| Work window | `workwindow:smoke` / `workwindow:lightning` alerts; `TRAFFICABILITY` code; `WORK_WINDOW_CLOSED` tool data | `manage_work_windows` (or `install_tile`) | restart delay hours; trafficability gate |
| Pest pressure | `weed_projection` forecast alert, `pestPressureIncidentView`, `weedManagementAlerts` | `scout_field` / `get_crop_guide` | projected seasons marked `forecast: true` |
| Perennial | `perennialBlockAlerts` and frost-injury stamp | `get_perennial_status` | block care/answer windows |
| Deep compaction | `deepCompactionCarryoverAlerts` | `get_soil_report` | disclosed carried factor (**F-03**, over-discloses) |
| Forecast | `get_weather_forecast` p10/p50/p90 with `FORECAST_UNCERTAINTY_LABEL` | read-only | `settlementInput: false` on forecast basis |

## Defects

- **F-05 (Low):** `TILE_BLOWOUT` notice lacks `enablingTool` and is absent from `NOTICE_TOOL_BY_CODE`; `noticeEnablingTool` returns `undefined` for the notice record itself (a parallel alert from `field.drainage.tileBlowout` is mapped to `repair_tile`).
- **F-06 (Low):** the weather event notices `EVENT_<ID>` (heat dome, flood, hail, wind, derecho, outage, replant squeeze) and the auto-opened incident notices `INCIDENT_<KIND>_OPENED` carry no structured `enablingTool`; `NOTICE_TOOL_BY_CODE` maps only six event codes (breakdown, cold_snap, forage_failure, pest_outbreak, theft, compound) and only the fire notice sets `enablingTool: 'respond_to_incident'`. The messages name the action in prose, so a text-only agent reading structured fields gets no resolved link.
- The forecast is advisory by construction: observation slices place forecast numbers under `FORECAST_BASIS` with `settlementInput: false`, so it cannot be mistaken for settlement truth.

## Verdict rationale

Cause, affected ids and enabling tools are published for the principal hazards before irreversible loss, and observation basis labels separate advisory projections from settlement truth. Two structured-enabling-tool gaps (F-05, F-06) are Low-severity.

