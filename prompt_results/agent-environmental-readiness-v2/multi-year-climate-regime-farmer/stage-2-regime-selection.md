# Stage 2 — Regime selection

**Verdict: Catalog-backed draw is real; the prompt-cited sequence API is dead.**

## Design intent

`lat.md/weather.md#Climate regimes` and `lat.md/catalog-domains.md#Registers and realism data` expect a coherent, catalog-backed regime sequence.

## What works

- [source-verified] `climateRegimeForYear` (`engine/weather.ts:851-875`) prefers the catalog's `annual_probability` bands (`catalog/data/climate/regimes.json`) and falls back to fixed probabilities; `createClimateSystem` (`:1079+`) is the catalog-aware authority and `agronomy.ts` consumes the persisted regime.
- [source-verified] `loadClimateCatalog` (`catalog/climate.ts`) loads the regimes; `lat.md/weather.md:41` documents neutral 0.50 / drought 0.12 / wet 0.10 / heat 0.08 / cool 0.06 / variable 0.04.

## What is broken or missing for the agent

- [source-verified] `climateRegimeSequence` (`weather.ts:894-914`) has **no callers** (H2); `advanceClimateState` reimplements suppression inline via `isWhiplashSequence` (`:1047-1049`), so the named, testable API can drift.
- [source-verified] `weatherYear(seed)` (`weather.ts:1400-1406`) generates 365 days with raw `dailyWeather` and accepts no climate/catalog argument; it has no callers either (H1). A caller planning from it gets neutral baseline weather while live runs use `weatherForRunDay`.

## How to fix

- Have `advanceClimateState` call `climateRegimeSequence` (or extract a shared `suppressWhiplash` helper); add `weatherYearFor(seed, climate?, catalog?)` delegating to `weatherForRunDay` and deprecate the raw form.

## Renewal (current source)

Stage is functionally complete at the live layer: `climateRegimeForYear`/`createClimateSystem` draw catalog-backed regimes. Both named APIs now exist — `weatherYearFor` (`weather.ts:1478`) delegates to `weatherForRunDay` — but neither has a production caller (F1/F2), an API-drift gap rather than a broken draw.
