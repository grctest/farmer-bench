# Stage 1 — Orientation

**Question:** does the agent see the current year's regime label and a catalog-backed outlook?

## Source-verified reads

- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1791-1822`, order 114, `readOnly: true`, phase `*`) returns `{ regime, history, definition, lastUpdateYearIndex, lastUpdateDay }`. `definition` is looked up from `context.catalog.climate.regimes` by `active.regimeId`, so the agent can see the catalog band (`definition.precipitation_multiplier`, `temperature_delta_c`, `growing_season_shift_days`, `min_years`/`max_years`).
- The observation mirrors the live regime: `buildObservationContext` builds `climateView` with `regime: { regimeId, kind, severity, endsYearIndex, endsDay }` and `enabledExtremePack` (`src/farmbench/engine/observe-views.ts:2383-2398`), attached as `climate` at `observe.ts:2584`.
- Regime truth is persisted on `state.climate.regime` by `advanceClimateState` (`weather.ts:1011-1055`) from the first Night tick, so a seeded session has a real label from year zero onward — `lat.md/weather#Climate regimes` explicitly says year zero reports a real regime.

## Gaps / broken

- **Stale tool description:** `climateTool.description` says `Returns an empty regime when the run is still in neutral year zero` (`advanced-systems.ts:1799-1800`). That contradicts both source (`climateRegimeForYear` draws for every `yearIndex >= 0`, `weather.ts:842-861`) and `lat.md/weather#Climate regimes`.
- No "outlook" beyond the active record and bounded history is published; `get_climate` exposes the `definition`, but not a forward multi-year sequence (the live engine rolls year-by-year).

**Verdict:** label and catalog definition are visible; description is misleading. **Runtime-probed: none.**
