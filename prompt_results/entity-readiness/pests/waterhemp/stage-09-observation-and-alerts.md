# 9. Observation and alerts

## Scope

Verify scouting observations, `scout_field`, `buildObservation` and threshold alerts disclose current pressure, the economic threshold, the stage window and the next enabling tool.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Scouting detail | `field-work.ts#scout_field` (order 17.5) returns `weeds`, `pestQuality`, `expectedLossPct`, `resistance`, `weedLadder`, `epidemiology` | source-verified | `epidemiology` carries `economicThreshold`, `actionThreshold`, `degreeDayThreshold`, `degreeDayShare`, `susceptibleStages` context |
| Persisted scouting record | `scout_field` writes `scoutingHistory` (max 12) with `focus: 'weed'`, `pressure`, `treatment {treat, economicThreshold, profileId}` | source-verified | persisted, state-derived |
| Threshold alert | `pests.ts#pestObservationAlerts` (line 749) called from `observe-views.ts` alert fan-in | source-verified | uses 7-day `pestScoutingAccumulatedPressure` |
| Alert profile | `pestObservationAlerts` → `profileForCropState` with equal `{weeds, insects, disease}` | source-verified | first crop profile wins: corn → `corn_rootworm`, soybean → `soybean_aphid` (misattributes waterhemp) |
| Alert disclosure | message includes pressure percent and `enablingTool: 'spray_field'` | source-verified | no numeric economic threshold, no stage window |
| Weed seedbank alert | `observe-alerts.ts#weedManagementAlerts` (line 2858) | source-verified | `weed:` (persisted) and `weed_projection:` (advisory) ids; enabling tool `scout_field` |
| Forecast alert | `observe-alerts.ts#pestForecastAlerts` (~2499) | source-verified | degree-day forecast threshold alert; provisional label for provisional profiles |
| Observation seam | `observe.ts#buildObservation` line 6152 `pestIncidentAdvisory` | source-verified | observation-only accumulator; never a `FarmState` member |
| Yield-limiter advisory | `observe-views.ts` line 4605 loop | source-verified | only `corn_rootworm` and `fusarium_head_blight`; waterhemp omitted |

## Trace

- **Exposed:** `scout_field`, `get_field_status`, `get_observation`, `get_scouting_history`.
- **Reachable:** field_work / observation domains, phase `*`.
- **Executed:** scouting writes bounded history; observation recomputes alerts every tick.
- **Effective:** alert ids are stable and singular (no minted lots/cash).
- **Observable:** pressure, weeds, resistance and seedbank stage are visible; economic threshold is visible on `scout_field` but not on the threshold alert itself.

## Status

- Evidence class: `source-verified`
- Outcome: **partially wired** — observability exists, but the threshold alert misattributes the profile and omits numeric threshold/stage window
- Related findings: F-01, F-06
