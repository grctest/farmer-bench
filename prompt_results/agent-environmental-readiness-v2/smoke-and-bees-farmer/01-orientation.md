# Stage 1 - Orientation

## What works (source-verified)

- The observation weather block publishes the smoke index, lightning flag and
  all three work-window verdicts whenever the work-window seam exists
  (`src/farmbench/engine/observe-views.ts` lines 2312-2329; schema in
  `src/farmbench/engine/observe.ts` lines 3041-3061). `workWindowAlerts` also
  reaches the alert list (`observe-views.ts` line 5067).
- `get_apiary_quality` publishes colony health/population, honey grade,
  `smokeTaintPct`, storage grade/loss, buyer standing, drought severity and a
  forage index (`src/farmbench/tools/registry/foundation.ts#apiaryQuality`,
  lines 778-900).
- Apiary alerts exist for bloom, water stress, low health, mites, smoke taint,
  siting hazards, queenlessness, feed ETA, withdrawal and dead colonies
  (`src/farmbench/engine/bees.ts#apiaryAlerts`, lines 842-960).
- The wildfire smoke event is listed as an event with its affected systems and
  is visible in the event list; an active event raises the cached work-window
  index (`src/farmbench/engine/events.ts` lines 1003-1018).
- `manage_work_windows read` returns the consolidated spray/harvest/outdoor
  verdicts plus alert ids (`src/farmbench/tools/registry/work-windows.ts` lines
  42-59).

## Gaps for an agent

- **`get_apiary_quality` is smoke-blind.** Its `forageIndex` is computed with
  no `smokeIndex` (`foundation.ts` lines 831-838) while the colony tick does pass
  one (`bees.ts` lines 1281-1289); the output has `smokeTaintPct` but no smoke
  index, work-window verdict or forage factor (`foundation.ts` lines 839-898).
  On a smoke day the tool can report a high forage index while the simulation
  curtails flight.
- **`manage_bees action=inspect` reports a default-weather forage index.** It
  calls `apiaryObservationProjection(entry, state)`
  (`src/farmbench/tools/livestock/registry-livestock-bees.ts` line 190); the
  projection only consumes smoke/weather through an optional weather argument
  (`apiary-quality.ts` lines 1116-1122, 1277-1290) that this caller never
  supplies, so temperature defaults to 10 C and the index sits near 0.14 all
  year.
- **The apiary smoke alert is a dead end.** It fires only at 55% taint although
  processing grade starts at 25% (`bees.ts` lines 896-904;
  `apiary-quality.ts` line 201), recommends `manage_bees action:store`, which is
  not a dispatched action (`registry-livestock-bees.ts` lines 254-272), and has
  no `enablingTool`.
- **Wildfire notices point at a tool with no smoke.** The notice enabling tool
  is resolved from the first affected system, `weather`, to
  `get_weather_forecast` (`events.ts` lines 102-121; catalog
  `events.json` lines 320-327), and that tool returns no smoke or work-window
  field (`src/farmbench/tools/registry/observe.ts` lines 500-621).
- `manage_work_windows read` does not publish the raw smoke index or restart
  delay; the number is visible only inside `reasons` when it is at least 35.

## Verdict

**Exposed but incompletely observable.** The smoke index and work-window
verdict are visible in the global weather block, but the apiary-specific
readouts do not connect them to taint, forage or a valid response action.
