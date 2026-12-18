# Stage 1 - Orientation

## What works (source-verified)

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:2881-2912`)
  is registered in the advanced-systems group (order 114, `phase: '*'`,
  read-only) and publishes the active regime record, bounded history, last
  update and the matching catalog definition. The regime record now carries
  `precipitationMultiplier`, `temperatureDeltaC`, `growingSeasonShiftDays` and
  `severity` (`src/farmbench/engine/weather.ts#climateRegimeStateForYear`,
  approx. 1200-1254), so the expected baseline shift is readable without
  knowing the catalog.
- `get_observation` carries a `climate` view (`regimeId`, `kind`, `severity`,
  `endsYearIndex`, `endsDay`, extreme pack) from
  `src/farmbench/engine/observe-views.ts` (`climateView`, approx. 4508-4521)
  and `src/farmbench/engine/observe.ts` (approx. 3100-3110, 4621).
- Year zero is a real catalog-backed regime, not a forced neutral: the climate
  system's first tick writes one (`src/farmbench/engine/weather.ts:1322-1367`
  calling `#advanceClimateState`), drawing from the catalog when present.
- Today's weather is resolved through the persisted regime by
  `src/farmbench/engine/weather.ts#weatherForStateRead` (approx. 2125-2163), the
  single read path.

## Gaps for an agent

- No forward view: `get_climate` returns only the active regime and past
  history, never the next years, and no other tool projects the sequence
  (see [05-advanced-tools.md](05-advanced-tools.md), H1).
- `get_climate` is not in the text-prompt tool slice: the committed reference
  artifact orders 503 of 517 tools before it (`docs/reference/tools.json` +
  `tools/climate.json`), while the text prompt lists at most 200 names
  (`src/farmbench/providers/prompt.ts#MAX_PROMPT_TOOL_NAMES` = 200) and the tool
  is in neither priority set. Text-only agents cannot discover it (Low).
- The tool description is stale: "Returns an empty regime when the run is still
  in neutral year zero" (`advanced-systems.ts:2890`, mirrored in
  `docs/reference/tools/climate.json:4`) contradicts the real year-zero draw.
- The observation view omits the applied multipliers that `get_climate` returns,
  so the cheap read is thinner than the expensive one (Low).

## Verdict

**Exposed and functional for the current year; no forward view.**
