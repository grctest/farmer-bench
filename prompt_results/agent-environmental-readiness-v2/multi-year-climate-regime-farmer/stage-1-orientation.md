# Stage 1 — Orientation

**Verdict: Regime is visible; tool description is stale.**

## Design intent

`lat.md/weather.md#Climate regimes` expects `get_climate` to report the active catalog-backed regime, bounded history and matching definition; `lat.md/information-programs.md#Advice and rumours` frames outlook use.

## What works

- [source-verified] `get_climate` (`tools/registry/advanced-systems.ts:1948-1960+`) reads `state.climate.regime` and its catalog definition; the climate view in `buildObservation` (`observe-views.ts:2160+`) publishes `regimeId`.
- [runtime-probed] `climateRegimeForYear('1', 0)` = `drought`; `climateRegimeSequence('1', 5)` = `[drought, neutral, wet, neutral, cool]`.

## What is broken or missing for the agent

- [source-verified] The tool description still says "Returns an empty regime when the run is still in neutral year zero" (`advanced-systems.ts:1956`), but `weather.ts:851-875` draws a real regime for year 0 and `lat.md/weather.md:41` says so (M4).

## How to fix

- Rewrite the description to "Reports the active catalog-backed regime, bounded history and catalog definition; year zero is already regime-labelled."

## Renewal (current source)

Stage is functional: `get_climate` reads `state.climate.regime` and the catalog definition, and `buildObservation` publishes `regimeId`. The only residual is the stale year-zero description (F4); `weatherYearFor` is now climate-aware but uncalled (F1).
