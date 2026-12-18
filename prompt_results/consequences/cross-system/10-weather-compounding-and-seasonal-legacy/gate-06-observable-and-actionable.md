# Gate 6 - Observable and actionable

**Verdict: PARTIAL.**

Evidence class: **source-verified**.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `get_events`, `get_events_summary`, `get_disaster_campaign`, `get_extreme_outlook`, `get_weather_forecast`, `manage_work_windows`, `get_field_status`, `get_drainage_status`, `get_herd_status`, `get_perennial_status`, `respond_to_incident` | registry entries in Gate 1 |
| Registration/availability predicate | `availableToolsForState` | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | observation projection and read tools | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/events.ts` |
| Engine mutation | none in the observation path; `buildObservation` is a projection | `src/farmbench/engine/observe.ts` |
| Scheduler/Night caller | Night caches work-window flags; events append notices; alerts project per round | `work-windows.ts#advanceWorkWindowNight` (148); `events.ts#stagedEventNotices` (301) |
| Persisted state | notices, alerts derived from state, cached `workWindow.today`, event records, incidents | `src/farmbench/engine/state/types.ts` |
| Observation/alert | `buildObservation`, `#observationDelta`; `observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `#deepCompactionCarryoverAlerts` | **source-verified** |
| Recovery action | every alert carries an `enablingTool`; `enabling-tool-integrity.ts` validates it against the live registry | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Buyer/disposal gate | not applicable to the alert itself | n/a |
| Ledger/NAV settlement | none from observation; forecasts never mutate | `weather.ts#assertForecastNotSettlementInput` (203) |
| Exact source symbol and evidence class | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`; `weather.ts#forecastIntervalCoverage` (1823) - **source-verified** | this session |

## Earliest actionable disclosure per hazard

| Hazard | Earliest disclosure | Enabling tool | Resolves? |
|---|---|---|---|
| Storm onset | staged `watch`/`warning` notices at 25%/10% of duration before onset for catalog events | event `enablingTool` from affected systems | yes, except heat dome |
| Heat dome | **no staged notice** - `stagedEventNotices` explicitly skips `heat_dome`; only 7-day `get_weather_forecast` and `get_extreme_outlook` | `get_extreme_outlook` | F-10-12 |
| Hail swath | hail event notice + per-field `hailDamagePct` telemetry at settlement; no pre-event swath forecast | `respond_to_incident` | swath itself is only disclosed after settlement |
| Frost window | frost event staged notice; harvest `FROST_RISK` refusal with override; frost protection arm | `harvest_field`, `manage_water_ops` | yes |
| Heat/cold band | herd alerts and notices (`HERD_ATTRITION`), THI/windchill readouts | `manage_livestock` | yes for livestock; dome uplift absent (F-10-02) |
| Trafficability | `TRAFFICABILITY` code with `install_tile`; work-window read | `manage_work_windows` / `install_tile` | yes |
| Smoke/lightning | `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` codes and alerts | `manage_work_windows` | yes |
| Tile blowout | `TILE_BLOWOUT` notice; alert "effective drainage throttled to 15%; call repair_tile" | `repair_tile` | yes (`observe-alerts.ts` 1246) |
| Burst pipe | `BURST_PIPE` notice; `PIPE_BURST_ACTIVE` with `repair_burst_pipe`; status row names `winterise_irrigation` | `repair_burst_pipe` | yes |
| Pest pressure | `pestObservationAlerts` from above-threshold scouting; `pestProfileDisclosure` labels provisional profiles | `spray_field` | yes |
| Perennial | `perennialBlockAlerts` | `get_perennial_status`, prune | yes |
| Deep compaction | `deepCompactionCarryoverAlerts` under `DEEP_COMPACTION_CARRYOVER_ID`, enabling `get_soil_report`; the advisory projection keeps `COMPACTION_PROJECTION_ID` | `get_soil_report` | yes |

## Actionability and anti-mutation checks

- `noticeEnablingTool` normalises every alert/notice hint and validates it against
  installed registry names; legacy aliases are mapped by
  `enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` **[source-verified]**.
- Forecasts are pure projections of seeded truth plus horizon-scaled noise
  (`weather.ts#forecastWeather` 604, `#forecastWeatherWithConfidence` 691).
  Submitted forecast records are scored by `forecastIntervalCoverage`, which
  skips target days in the future (1871-1883) and never writes production,
  health, inventory, quality or cash **[source-verified]**.
- `stagedEventNotices` derives watch/warning from the same seeded draw as the
  actual event (`nextScheduledEvent` 265-298), so the notice cannot promise an
  event the tick will not create.

## Gaps

- F-10-12: heat dome has no staged watch/warning (only forecast/outlook), and
  `state.events` is never pruned so old events remain visible forever.
- F-10-08: the declared extreme trigger is only disclosed when
  `includeDeclaredTrigger` is passed.
- Campaign steps are disclosed through `get_disaster_campaign` but do not emit
  watch/warning notices before each step.
