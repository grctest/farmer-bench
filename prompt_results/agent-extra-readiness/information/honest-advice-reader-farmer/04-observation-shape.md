# Stage 4 — Observation shape

Question: trace `adviceObservation`; exactly which fields are published and which are concealed?

## What works

- `src/farmbench/engine/info-network.ts#adviceObservation` returns `AdviceObservation` = `sourceId`, `kind`, `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest` (source-verified, lines 409–468). `truth` and the noise draw are never part of the returned object.
- The error band is computed from published parameters only: `(|bias| + (1 - accuracy)) * max(1,|rounded|) * 1.5 * fidelity`, rounded up to 0.25-unit buckets, with `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15`. It never uses `|rounded - truth|`.
- Both live callers (`src/farmbench/tools/registry/info-advice.ts` line ~598 and `src/farmbench/engine/market-advice.ts#advanceAdviceNight` line ~381) consume the same shape.

## What is broken or missing

- The tool layer goes beyond that shape. The `get_advice` response also publishes `forecast` (including `point.tMinC`, which is the exact `truth` fed to `adviceObservation` for `weather`/`cold`/`frost`), `storm` (the exact 0/1 truth), `observationFidelity`, `errorBandBeforeSensor`/`errorBandAfterSensor`, and `heatRisk` (F2, F4).
- `AdviceRead.errorBand` is documented as an "upper bound" (`info-state.ts` line 181) while `AdviceObservation.errorBand` says it is "not a guaranteed upper bound" (`info-network.ts` line 414). The band is conservative for most sources but is not a bound in general (low).

## Evidence

- Source-verified: `info-network.ts#adviceObservation`; `info-advice.ts#weatherAdviceGround`, `#publishedForecast`, response literal.
