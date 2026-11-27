# Stage 4 — Water quality, weather and season chain

**Verdict: Mostly functional.** Season bounds gate actions and fit the 120-day growth; weather changes health/mortality. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `AQUACULTURE_SEASON_CHAIN`, start 60 / end 330 | `src/farmbench/engine/lifecycle-chains.ts:318-357` | source-verified |
| Season gate applied to stocking/harvest | `animal-enterprises.ts:339-349`, `:705-711`, `:785-791` | source-verified |
| Night season notices | `animal-enterprises.ts:478-486` | source-verified |
| Drought/heat affects water delivery and stress | `animal-enterprises.ts:352-358`, `:488-521` | source-verified |

## Full trace

- **Public tool / exact schema.** `get_lifecycle_chain` exposes bounds; no caller season override.
- **Handler.** `pondActionInSeason` allows carry-over harvests from earlier years but refuses new out-of-season cycles with `OUT_OF_SEASON` + enabling tool.
- **Night caller.** `advanceAquacultureNight` emits `POND_SEASON` at boundaries.
- **State + invariants.** `stockedYearIndex/Day`, `growthDays` persist.
- **Observation / alert.** `fishPondStatus` publishes `inSeason`, `seasonStartDay`, `seasonEndDay`, `lateHarvestMortalityEstimatePct`.
- **Ledger / NAV.** Mortality disposal posted at Night (stage 5).
- **Exact source symbols.** `AQUACULTURE_SEASON_CHAIN` `lifecycle-chains.ts:318`; `POND_SEASON_START_DAY` `:356`; `pondActionInSeason` `animal-enterprises.ts:339`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Source arithmetic: 330−60 = 270-day season > 120-day growth → the cycle fits within one season and the 365-day horizon. No impossibility.
- Drought via `dailyWeather` reaches mortality and health (not cosmetic). Pass.
