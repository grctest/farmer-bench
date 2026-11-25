# Stage 1 — Orientation (multi-year-climate-regime farmer)

**Stage question:** do `get_field_status` / `get_climate` show the current year's regime label and a catalog-backed outlook?

Verdict: **Partially exposed, partially functional.** The current regime label, bounded history and matching catalog definition are visible; there is no forward outlook and the tool description is stale.

## What works (exposed + reachable + functional)

- `get_climate` is registered in `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts#climateTool:1667`, spread into the canonical registry at `src/farmbench/tools/registry.ts:184`), is `phase: '*'`, read-only, and returns `regime`, `history`, `definition` (looked up by `regimeId` in `context.catalog.climate.regimes`), `lastUpdateYearIndex`, `lastUpdateDay` (`advanced-systems.ts:1677-1695`).
- `buildObservation` carries `climate` with `regimeId`, `kind`, `severity`, `endsYearIndex`, `endsDay` and `enabledExtremePack` (`src/farmbench/engine/observe.ts:933-942`, assembled at `:1323`; derived in `src/farmbench/engine/observe-views.ts#climateView:1053-1066`). So an agent sees the active regime in the ordinary observation, not only via a tool call.
- The regime is real in year 0 now: `advanceClimateState` assigns a candidate for every year including 0 (`src/farmbench/engine/weather.ts#advanceClimateState:890-934`), and `createClimateSystem` runs first in the canonical system order (`src/farmbench/engine/systems.ts:161`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`), so the observation is non-empty from day 1.
- `get_field_status` exposes per-field weather/soil via `FieldObservation` (`src/farmbench/engine/observe.ts:130-190`; `src/farmbench/engine/observe-views.ts:1225-1274`), so a regime-shifted local signal is visible there through `localWeather`.

## What is broken / missing for an AI agent

1. **No outlook.** `get_climate` returns only the *active* regime plus past history; it never calls `climateRegimeSequence` (`src/farmbench/engine/weather.ts#climateRegimeSequence:759`) and has no `outlook`/`nextRegime` field. The persona cannot see the cat-backed multi-year *sequence* before choosing a crop/planting date. `lat.md/weather.md#Climate regimes` describes history and catalog definition, not a forward view.
2. **Stale perception text misleads the agent.** The `get_climate` description still says "Returns an empty regime when the run is still in neutral year zero" (`advanced-systems.ts:1676`) even though year 0 is now populated (`:712-714`, `890-934`). An agent may treat a real drought/wet label as `null`.
3. **No provenance discount.** The catalog regimes are all `provenance: { source: "estimate", confidence: "low" }` (`src/farmbench/catalog/data/climate/regimes.json`), but `get_climate` returns the definition object without explicitly flagging confidence; the agent cannot weight a provisional regime.

## How to fix

- Add `outlook: climateRegimeSequence(seed, clock.yearIndex + N, catalog).slice(clock.yearIndex + 1)` to `get_climate` data and to `climateView` in `observe-views.ts#climateView:1053`, with `enablingTool: 'get_climate'` on a `climateAlerts()` entry.
- Update the description at `advanced-systems.ts:1676` to state that year 0 carries a real regime.
- Echo `definition.provenance.confidence` in both `get_climate` and the observation climate block.

Cross-refs: [[lat.md/weather#Climate regimes]], [[lat.md/tool-catalog#Observation and memory]], [[lat.md/tool-domains#Schema fallbacks]].
