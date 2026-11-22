# Stage 5 — Advanced tools

The prompt asks whether regime controls are reachable on the public tool surface with enabling tools before planning. There is exactly one climate tool — `get_climate`, a read-only report — and it is properly registered and wired to catalog data. There are no regime controls (reasonable, since the regime is exogenous), and no alert, enabling tool, or fallback-schema entry that tells the agent the regime matters.

## What works

- `get_climate` is defined as `climateTool` (`src/farmbench/tools/registry/advanced-systems.ts#climateTool:1614-1643`): `name: 'get_climate'`, `domain: 'climate'`, `action: 'get_regime'`, `phase: '*'`, `readOnly: true`. It reads `state.climate?.regime` (`:1625`), finds the catalog definition by `regimeId` (`:1629-1631`), and returns `regime`, `history`, `definition`, `lastUpdateYearIndex`, `lastUpdateDay` (`:1635-1641`). [[lat.md/tool-catalog#Info, compliance, and systems]]
- It is included in `advancedSystemsToolEntries` (`advanced-systems.ts:1720`), so `TOOL_REGISTRY`/`providerVisibleTools` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`) expose it to the agent; domain `'climate'` and phase `'*'` mean no phase lock. [[lat.md/tools#Tool registry]]
- `get_climate` truthfully reports an empty regime in year zero (`:1623,1636`), so it is not lying about the missing baseline — it is simply uninformative for a single-year run.
- The dispatcher enforces phase/read-only semantics uniformly (`src/farmbench/runner/dispatcher.ts#invokeTool`), and `get_climate` mutates nothing.

## What is broken or missing for an AI agent

- **F-07 — no enabling tool, no alert, no guidance.** `get_climate` returns raw regime data with no `enablingTool` pointing at a planning action, and `buildObservation` has no climate alert that would prompt the call (grep of `observe.ts` for `climate|regime|outlook` returns only the greenhouse import at `:117`). The agent has no tool-surface hint that the regime should change its crop or planting choice. [[lat.md/tools#Observations]]
- **F-06 — fallback schema omission.** `input-schema-fallbacks.json#tools` has no `get_climate` key (verified by parsing the JSON), while `get_weather_forecast` is present with `days`/`field_id`. Native providers therefore see only the generic common keys for this tool. [[lat.md/tool-domains#Schema fallbacks]]
- **No regime controls and no scenario tool.** There is no `set_climate_regime`, `advance_climate`, or `get_climate_outlook` tool: a tools-wide grep for `regime` finds only `get_climate` plus an unrelated scheduler comment (`src/farmbench/tools/registry/scheduler.ts:523`). The persona cannot choose, preview, or stress-test a regime, and the `coherentRegimeSequence`/`WET_DRY_MARKOV` machinery ([[lat.md/weather#Daily weather]]) is not exposed through any tool.
- **F-02 — the catalog definition the tool reads is not the one the simulation uses in standard runs.** `get_climate` looks up `context.catalog.climate.regimes` (`advanced-systems.ts:1629-1631`), which is present in the bundle, while `createClimateSystem` was built without that catalog in standard runs (`systems.ts:63-85,144`). An agent reading the "wet = 1.35× precipitation" definition may be reasoning about physics the standard run will not apply (the hard-coded `CLIMATE_REGIME_SHAPE` at `weather.ts:475-478` happens to match today, but the two tables can drift independently).
- `get_climate` is read-only and bound to phase `'*'`, so it is callable even in forced night sessions; that is correct, but it means the agent can call it at the end of the run when the regime has just rolled for year 1 (`clock.ts:125-130`) and mistake a never-applied boundary regime for actionable information.

## How to fix

1. Add `get_climate` to `input-schema-fallbacks.json#tools` and extend its result with `planningImplications` and `enablingTool: 'plant_field' | 'record_crop_plan'` so the read leads to an action.
2. Add a `climateAlerts()` source to `buildObservation` (`observe.ts`) that fires when a new regime is set or about to expire, naming `get_climate` and the recommended planning tool.
3. (Optional, for controllability) add a read-only `preview_climate_sequence tool` that calls `climateRegimeSequence` + `coherentRegimeSequence` for the next N years so the agent can see coherence; do **not** add a write tool unless regimes become a player decision.
4. Pass the same catalog object to `get_climate` and `createClimateSystem` so definition and physics cannot diverge; add an assertion that the displayed multipliers equal the applied ones.

## Evidence

Source-verified: `advanced-systems.ts:1614-1643,1720`; `input-schema-fallbacks.json#tools` (parsed, no `get_climate`); `observe.ts:117` (only greenhouse climate match); `scheduler.ts:523`; `systems.ts:63-85,144`; `weather.ts:445-494`; `registry.ts#TOOL_REGISTRY`; `dispatcher.ts#invokeTool`; `clock.ts:125-130`. Runtime tool-list probe unavailable (environment EIO), see folder README.
