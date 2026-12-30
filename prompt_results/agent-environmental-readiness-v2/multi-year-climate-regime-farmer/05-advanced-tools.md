# 05 — Advanced tools

**Scope.** Are regime controls reachable on the public tool surface for the
agent to use?

## What works

- `get_climate` is the climate entry in
  `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`
  (`climateTool`, order 114, `domain: 'climate'`, `action: 'get_regime'`,
  `phase: '*'`, `readOnly: true`). It is reachable in every phase and appears
  in `availableTools` on day 1 (runtime-probed).
- It resolves the catalog definition from the dispatcher context
  (`context.catalog.climate.regimes`), so it reports the catalog-backed regime
  data rather than a hard-coded table.
- `get_climate` is the only tool whose description/feature mentions the
  multi-year climate regime (verified against `exportToolSchemas()`); the
  rest of the surface is unaffected.

## What is broken or missing

**F-03 (High) — there are no regime controls and no regime-aware planning
tool.** The prompt's stage asks for "regime controls"; the public surface
exposes only the read-only `get_climate`. There is no tool to request a
regime scenario, seed, or forecast; no tool that returns a regime-conditioned
crop/planting recommendation; and no `enablingTool` link from the observation
climate block to `get_climate`. The full list of climate-adjacent tools is
`get_climate`, `get_field_microclimate`, `set_field_microclimate` — the latter
two are field microclimate, not the regional regime.

**F-09 (Low) — schema and description are wrong.** Because `get_climate` has no
hand-written `inputSchema`, `exportToolSchemas()` serves the generic read
fallback:
`["days","fromDay","limit","mode","toDay","yearIndex","zone_id"]` — six of
which the handler never reads. The description ("Returns an empty regime when
the run is still in neutral year zero") is stale relative to
`climateRegimeForYear`, which draws a real regime for year zero.

**No currently-applied-shift readout on the tool.** `get_climate` returns the
raw regime record and the catalog definition, but not the resolved shift
(total precip/temp/solar/wind multipliers after `severity`, or the effective
GDD shift). An agent has to combine `regime` and `definition` itself.

## How to fix

1. Define the intended advanced-tool surface for this lens. If the regime is
   strictly exogenous, document that "controls" are not part of the design and
   instead add a read-only `outlook` block to `get_climate` (next-year
   candidate probabilities, remaining years in the current regime). If agent
   control is intended, add a scenario/regime-selection tool to
   `advanced-systems.ts` and route it through `run-config`.
2. Add a hand-written closed `inputSchema` to `climateTool` (no arguments,
   or optional `includeHistory` / `includeDefinition`) and register it in
   `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; update the description.
3. Publish the resolved multipliers (`effectivePrecipitationMultiplier`,
   `effectiveTemperatureDeltaC`, `effectiveGrowingSeasonShiftDays`) in the
   tool data, and add `enablingTool: 'get_climate'` to `climateView` and
   `forecastBand` in `observe-views.ts`.

Evidence: `source-verified` + `runtime-probed`
