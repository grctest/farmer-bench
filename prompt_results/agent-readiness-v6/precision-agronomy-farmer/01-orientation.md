# Stage 1 - Orientation

Can the agent see field/zone truth, information freshness, sensor coverage, trial
confidence and the next enabling tool without hidden-state leakage?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - field/zone | `get_field_status` and `get_zone_detail` registered once in the observe registry; zone reads use the management-zone or realism-zone seam (`irrigationZoneIds`, `src/farmbench/engine/variable-irrigation.ts:42`) | source-verified | pass |
| Exposed - climate/advice | `get_climate`, `get_advice` registered once (`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; advice from `src/farmbench/engine/info-network.ts#adviceObservation`) | source-verified | pass |
| Exposed - VOI | `get_value_of_information` registered once (`src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`) | source-verified | pass |
| Exposed - observation | `get_observation` projects the structured snapshot (`src/farmbench/engine/observe.ts#buildObservation`) | source-verified | pass |
| Reachable | read-only `get_` tools with no opening-state prerequisite; VOI accepts an optional `fieldId` and returns `UNKNOWN_FIELD` with `enablingTool: get_fields` for a sold field | source-verified | pass |
| Executed | VOI handler reads persisted sensors/subscriptions/scouting/trials/forecasts and returns published costs plus enabling tools per row | source-verified | pass |
| Effective | sensor coverage/accuracy/outage, subscription term, scouting precision, trial confidence and forecast calibration all come from persisted state | source-verified | pass |
| Observable / recoverable | every pricing row names `buy_sensor`/`subscribe`/`scout_field_visit`/`run_strip_trial`/`submit_forecast`; imagery alerts name `order_imagery` (`imageryAlerts`) | source-verified | pass |
| No hidden truth | imagery stores only noisy bounded values (`orderImagery`); scouting records are noisy; advice is biased/uncertain | source-verified | pass |
| Settled / durable | read-only; snapshot persists across ticks | source-verified | pass |

## Trace

- Public tools: `get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`,
  `get_value_of_information`, `get_observation`.
- Registration: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) via
  `infoValueToolEntries` and the observe registry.
- Handler: `get_value_of_information` invoke (`info-value.ts`), `adviceObservation`
  (`info-network.ts:445`).
- Persisted state: `extendedSystems.infoNetwork` (sensors, subscriptionRecords,
  scoutingHistory, stripTrials, forecastSubmissions), field zones/managementZones.
- Observation: structured snapshot fields plus imagery alerts.
- Ledger/NAV: none (read-only).

## Gaps

- The value-of-information tool is descriptive: it lists costs and precision but does
  not estimate expected return (F08-02).
