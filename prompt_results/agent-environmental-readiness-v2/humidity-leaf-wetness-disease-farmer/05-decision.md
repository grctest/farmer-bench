# Stage 5 - Decision

## What works (source-verified)

- Scouting: `scout_field` is a paid, owner-hours action that reveals bounded findings with an 80% band and keeps a 12-visit history
  (`src/farmbench/engine/scouting.ts`); `get_scouting_history` merges free walks.
- Treatment: `spray_field` books a fungicide order (label-checked, hygienic,
  weather-window gated); a recent spray halves infection pressure in the next
  tick's calculation.
- Resistance and stage checks gate the spray (`application-constraints.ts`),
  and the pest profile's susceptible stages zero pressure outside them.
- `pestObservationAlerts` raises a `spray_field` alert from an above-threshold
  scouting read, and `pestForecastAlerts` adds a forecast-based alert (prompt
  note Y-01/Y-03).
- The spray threshold requires a fresh matching scouting read
  (`src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`).

## Gaps for an agent

- The economic threshold is published by `scout_field` (resolved Y-01), but the expected loss in bushels/cents at a given pressure is not; the agent knows the threshold, not the payoff (Low).

## Verdict

**Exposed, reachable and functional**: scouting and fungicide mutate disease state.
