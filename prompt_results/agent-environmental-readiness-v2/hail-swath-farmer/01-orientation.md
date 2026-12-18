# Stage 1 - Orientation

Evidence: **source-verified** from current `src/`; **historical** where it cites
the previous report. No runtime probe was run.

## What works (source-verified)

- `get_observation` (`src/farmbench/tools/registry/observe.ts` ~316-360) builds
  the full observation: the `weather` block publishes today's `windMs` and
  `windDirectionDeg` (`src/farmbench/engine/observe-views.ts` ~2280-2329), and
  each field block publishes `locationM`, the resolved microclimate
  (`hailRiskMultiplier`, `explicit`), `hailDamagePct` and
  `hailReplantRecommended` (`observe-views.ts` ~3766-3907).
- `get_field_microclimate` (`observability.ts` ~2375-2447) returns the persisted
  profile, resolved location, local rain/temperature/wind speed versus regional
  and the work-window verdict per field.
- `get_weather_forecast` (`observe.ts` ~500-620) returns 1-7 day point forecasts
  whose `point` is a `DailyWeather`, so `windDirectionDeg` is available, with
  central-80 bands (free bands are coarsened; `weather_premium` tightens them).
- `get_climate` (`advanced-systems.ts` ~2884) publishes the regime; the event
  tools (`get_events`, `get_events_summary`, `get_disaster_campaign`) publish
  active events with stage and magnitude, and the event system emits
  watch/warning notices ~1 day ahead of a seeded hail onset
  (`events.ts` ~300-355, look-ahead `EVENT_STAGE_LOOKAHEAD_DAYS`).
- `arm_disaster_campaign` (events registry ~243-364) lets the agent stage a
  hail event on a chosen future day (H-01 resolved).

## Gaps for an agent

- **No swath geometry readout** (M3): the agent sees field location and wind
  direction but not the band centre, half-width, peak or its perpendicular
  distance, so it cannot compute which fields the swath will strike before the
  damage appears.
- **Damage units are inconsistent** (H2): `hailDamagePct` is 0-100 but the
  alert and replant flags compare it to 0.2/0.35, so after any hail the alert
  and `hailReplantRecommended` are effectively always on. Orientation reads
  therefore cannot distinguish struck from spared fields.
- **Severity mapping is internal** (M5): the event summary publishes a
  magnitude (hail band 0.45-1.05) while crop damage uses a separate
  `HAIL_EVENT_INTENSITY` table (0.45/0.7/1.0); the agent cannot map one to the
  other.
- `get_field_microclimate` publishes wind speed but not wind direction
  (`observability.ts` ~2419-2427), although the swath draw uses the direction.

## Verdict

**Exposed and functional** for threat and realized damage - wind, locations,
event warnings, arming and damage telemetry all exist. The swath geometry and a
usable damage scale are still hidden from the agent.
