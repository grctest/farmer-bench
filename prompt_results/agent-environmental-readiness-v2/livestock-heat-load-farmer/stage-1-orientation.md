# Stage 1 - Orientation

Goal: the agent sees daily `tMaxC`, thermal bands, herd status, ration scores and shelter
inventory - heat pressure versus cooling capacity - before acting.

## What the agent can read

- `get_herd_status` (`tools/registry/foundation.ts#herdStatus`) per herd:
  - `thermal`: `thi` (`livestock-depth.ts#heatStressIndex`), `windChillC`
    (`#coldStressIndex`), `heatDanger` (`#heatStressDanger`), `coldDanger`,
    `heatThreshold` (`#heatStressThresholdForHumidity`), `coldThreshold`
    (`#COLD_DANGER_WINDCHILL_C`) and `shelterKind` (default `'open'`);
  - `housing` (mode, housing id, paddock, kind, occupancy, capacity), `reserves`
    (feed/water days), `herdRationStatus`, `water`, `newborn`, `care`, `bcsTrend`.
- The herd weather comes from `weatherForStateRead` with `context.seed` (falling back to
  `state.configId`), so it is regime-aware.
- `get_climate` exposes the active regime; `get_observation` publishes
  `environmentalReadinessAlerts` (heat-window alerts for layers/feedlots, water-freeze
  alerts, newborn cold-wet alerts) and `projectHerdBlocks` exposes today's thermal block.
- Shelter/cooling controls are discoverable through `manage_livestock`'s description
  (`shelter (shelterKind: open/windbreak/shelter/barn)`, `microclimate (brooderTempC,
  creepZoneWarmed, predatorProofed, airflowHours)`), and `get_herd_status` shows
  `shelterKind`.

## What works

- Today's heat danger is visible per herd, with the humidity-matched threshold and the THI
  value; an agent can tell a hot day from a warm one.
- Housing occupancy and capacity expose crowding, which deepens heat intake
  (`densityRatio` in `heatIntakeFactor`).
- Ration status and reserve days expose feed/water pressure, and water availability is
  reported.

## What is broken or missing

- Cooling capacity is not in the status read: `ventilationAirflowHours` (the persisted
  airflow that cuts heat intake by up to 0.12) is not published by `get_herd_status`, and
  the `microclimate` action has no read-only branch - calling it without a change argument
  returns `VALIDATION_ERROR`. An agent must remember what it set.
- `thermal` reports the raw THI, not the mitigated thermal load or the intake factor, so
  the effect of shelter on the day's read is invisible; only `shelterKind` is shown.
- The fallback seed `state.configId` can differ from the run's published weather seed, so
  in a context without `seed` the thermal read may not match settlement.
- No herd-level inventory of shade/cooling assets (fan, ventilation, sprinkler) exists
  beyond `shelterKind` and `airflowHours`.

## Evidence

`src/farmbench/tools/registry/foundation.ts#herdStatus` (280-330, 560-600),
`src/farmbench/engine/livestock-depth.ts#heatStressIndex` (270-310),
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (1190-1280),
`src/farmbench/tools/livestock/registry-livestock-followups.ts#shelterFollowup`
(967-1036).
