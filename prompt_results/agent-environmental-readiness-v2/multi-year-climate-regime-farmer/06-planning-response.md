# Stage 6 - Planning response

## What works (source-verified)

- Regime shifts reach real decisions: planting windows and soil temperature
  read regime-aware weather (`weatherForStateRead`), drought/wet precipitation
  reaches soil water and water stress, wet-day probability changes planting and
  spray windows, and `growingSeasonShiftDays` scales GDD in the thermal path
  (`agronomy.ts:1379-1392` -> `phenology.ts#gddForDay`, approx. 508-531).
- Crop choice and planting date are real agent decisions through `plant_field`
  (`tools/registry/field-work.ts:291`) with catalog windows and gates.
- The growing-season shift claim from the prompt author's notes verifies: the
  stored shift is consumed on the live thermal path, not just in a helper.

## Gaps for an agent

- No tool shows a regime-adjusted expectation for a candidate crop or planting
  date (expected GDD, water deficit, frost/heat exposure, yield band). The agent
  must infer the regime's meaning from the label and the catalog definition
  (H1).
- The multi-day forecast the agent would plan with ignores the regime (H3), so
  its planting/spray timing inputs disagree with settlement weather.
- There is no in-season regime change to respond to (H2): the regime is fixed
  for all 365 decision days, so "responding to persistence" is only a
  between-season concept. A multi-year plan cannot be expressed in one run.
- Whiplash can change the current year's regime before the season starts (in a
  multi-year run), but the suppressed original is not published (M2), so a plan
  based on the catalog probability is silently invalidated.

## Verdict

**Functional: the regime changes real outcomes; the response is
under-supported.**
