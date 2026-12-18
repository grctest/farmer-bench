# Stage 4 — Observation shape

**Question:** trace `adviceObservation`; exactly which fields are published (accuracy, bias, absolute error) and which are concealed?

## What works

- `src/farmbench/engine/info-network.ts#adviceObservation` (`info-network.ts:429–468`) returns `AdviceObservation` (`info-network.ts:409–422`) with exactly `sourceId`, `kind`, `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest`. Neither `truth` nor the noise draw is ever part of the returned object, even though both are function inputs. Its live callers are the immediate read (`info-advice.ts:598–603`) and Night delivery (`market-advice.ts#advanceAdviceNight`, `market-advice.ts:381–386`); both consume only the sanitized shape.
- The band is from published parameters only: `(|bias| + (1 - accuracy)) * max(1, |rounded|) * 1.5 * fidelity`, rounded up to 0.25-unit buckets, floored by `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (`info-network.ts:402`, `453–458`). It never uses `|rounded - truth|`, so a single read's `value ± errorBand` cannot solve for truth.
- `errorBandBeforeSensor`/`errorBandAfterSensor` (`info-advice.ts:775–788`) re-derive the same band at two fidelities and publish no second `value`.

## What is broken or missing

- The tool response goes well beyond the sanitized shape (F2). For `weather`/`cold`/`frost`, `weatherAdviceGround` sets `truth = forecast.point.tMinC` (`info-advice.ts:128–152`) and `publishedForecast` (`info-advice.ts:187–211`) spreads the forecast and tightens only `confidence`, leaving `point.tMinC` untouched; the response publishes `forecast: published` (`info-advice.ts:799`) and `AdviceRead.minTempC = weather.forecast.point.tMinC` (`info-advice.ts:623–625`). For `storm`, `truth` is the 0/1 boolean republished as `storm` in `topicData` (`info-advice.ts:110–121`, sanitized at `167–184`, published at `795`). These are exact truth anchors, not bands.
- The response also publishes `observationFidelity` (`info-advice.ts:773`) and, when a signal is staged, `lagDays` (`info-advice.ts:751`) — the two fields needed to reconstruct the noise multiplier. `heatRisk` (`info-advice.ts:796–798`) exposes a thresholded truth comparison.
- **F6 (LOW):** `info-state.ts#AdviceRead.errorBand` is documented as a "Fidelity-scaled published upper bound on plausible error" (`info-state.ts:182`), while `AdviceObservation.errorBand` is "Coarse published error scale ... not an error bound" (`info-network.ts:414–415`). The band is not a bound in general; the state comment is wrong.

## Evidence / live-caller chain

- `info-network.ts#adviceObservation` → `info-advice.ts#invoke` → response literal `info-advice.ts:730–801`; `info-advice.ts#weatherAdviceGround` → `#publishedForecast` → `forecast` field. All source-verified.
- No fixed-seed dispatcher probe was run; runtime behavior was not re-probed.
