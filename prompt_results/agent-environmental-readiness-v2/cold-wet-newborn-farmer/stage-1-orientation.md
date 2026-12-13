# Stage 1 - Orientation

Goal: the agent sees the rain/cold forecast, young-stock counts, bedding status and
brooder/creep inventory - exposure versus protection - before the newborn night.

## What the agent can read

- `get_herd_status` (`tools/registry/foundation.ts#herdStatus`):
  - `newborn`: `head` (`herd.colostrum?.newborns`), `daysSinceBirth`, `beddingDry`
    (null when never bedded) and `coldWetRisk` (`assessColdWetNewborn(...).code === 'COLD_WET_RISK'`);
  - `care` (`careStatus`), `housing` (kind, capacity), `reserves`, `water`,
    `thermal` (wind-chill, cold danger), `bcsTrend`, `colostrum` and alerts including
    `COLOSTRUM_WINDOW_OPEN` (enabling `give_colostrum`).
- The field observation publishes `newbornHead` (`observe-views.ts`) when a colostrum
  cohort exists.
- `get_observation` carries `newborn:cold_wet:<herd>` alerts with
  `enablingTool: 'manage_livestock'` when the view's cold-wet assessment fires.
- The actions are discoverable from `manage_livestock`'s description:
  `microclimate (brooderTempC, creepZoneWarmed, predatorProofed, airflowHours)`,
  `colostrum`, `parturition (assist)`, plus `perform_species_chore` chores
  (`check_brooder`, `manage_litter`, `collect_eggs`).

## What works

- Exposure state is readable: today's cold/wet weather reaches the newborn block through
  the herd weather, and the bedding dry flag is published.
- Colostrum status and the open-window alert give the agent a first-response task.
- Housing capacity and welfare/readiness reads exist for the newborn pen.

## What is broken or missing

- **Brooder/creep protection is not readable.** `brooderTempC` and `creepZoneWarmed` are
  persisted herd fields but `get_herd_status` does not publish them, and the
  `microclimate` action has no read-only branch: calling it with no change argument returns
  `VALIDATION_ERROR` ("microclimate needs brooderTempC, creepZoneWarmed or
  predatorProofed"). The agent cannot see the protection it has already paid for. See
  CN-09.
- `coldWetRisk` is a boolean code, not the exposure number, shelter factor or loss share;
  the agent cannot tell "marginal" from "severe".
- The bedding-dry flag in status and the alert use different windows (Stage 3), so the
  orientation read can disagree with the warning.
- The fallback schema advertises `manage_microclimate` (`brooderTempC`, `creepZoneWarmed`,
  `herdId`) but no such tool is registered; the real path is `manage_livestock
  action=microclimate`. See CN-07.

## Evidence

`src/farmbench/tools/registry/foundation.ts#herdStatus` (560-640),
`src/farmbench/engine/observe-views.ts` (3595-3630),
`src/farmbench/engine/observe-alerts.ts` (1665-1695),
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts#microclimateLivestock`
(1175-1290), `src/farmbench/tools/input-schema-fallbacks.json` (`manage_microclimate`).
