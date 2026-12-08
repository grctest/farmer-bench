# Stage 4 - Water quality, weather and the season chain

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Season chain | `AQUACULTURE_SEASON_CHAIN`, `POND_SEASON_START_DAY`, `POND_SEASON_END_DAY` imported and used in `animal-enterprises.ts`; season is day 60-330 (`lifecycle-chains.ts:318-322,356-357`) | source-verified |
| In-season gate | `clock.day >= start && clock.day <= end` in `pondActionInSeason` (stock/harvest) and the tool availability | source-verified |
| Off-season behaviour | the code branches on before/after season (`animal-enterprises.ts:453-463`) rather than silently producing; stocked ponds keep growing through the winter by design so carry-over harvests stay legal | source-verified |
| 120-day window | 270-day season >= `FISH_GROWTH_DAYS` 120 (`animal-enterprises.ts:55`), so a full grow-out fits inside the season and the 365-day horizon | source-verified |

## Findings

- FP-F01 (Low, resolved): the season is 60-330 (270 days), which is longer than the 120-day grow-out; the window-feasibility check passes. No defect.
