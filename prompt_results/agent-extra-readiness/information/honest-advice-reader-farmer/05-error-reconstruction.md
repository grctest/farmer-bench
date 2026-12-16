# Stage 5 — Error reconstruction

Question: can a published absolute error plus a known realized value solve for the hidden truth, making the withholding cosmetic?

## What works

- From `value` and `errorBand` alone, no: the band is `(|bias| + spread) * max(1,|value|) * 1.5 * fidelity` rounded up. Since it is a function of the already-published `value`, accuracy, bias and fidelity, it adds no information about `truth`. Solving `value = truth*(1+bias) + noise*spread*|truth|` still leaves the unknown noise draw.
- The `errorBandBeforeSensor` / `errorBandAfterSensor` pair (`info-advice.ts` lines 775–788) re-derives the same band at two fidelities; it publishes no second `value`.

## What is broken

- The noise draw is not independent per topic. `src/farmbench/tools/registry/info-advice.ts` draws it with `uniform(seed, 'advice', day, rngPhaseCoordinate(yearIndex, phase, 'advice', source.id), 0)` (lines ~581–597): the coordinate names the source only, not the topic or subject, and the index is always 0.
- For `weather`, `cold` and `frost` the handler sets `truth = forecast.point.tMinC` (`weatherAdviceGround`) and republishes that same point in `forecast` (`publishedForecast` tightens only the p10/p90 intervals, and the response includes `forecast: published`). For `storm`, `truth` is republished as `storm: boolean` in `topicData`.
- Therefore an agent can: (1) buy a weather-topic read from source S in phase P; (2) read `truth` from `forecast.point.tMinC`; (3) recover the normalized draw `u = (value/truth - 1 - bias) / (spread * fidelity * staleness)` using the published `observationFidelity` and `lagDays`; (4) buy a different topic from S in the same phase/day (the dedupe key includes the topic); (5) solve `truth2 = value2 / (1 + bias + u * spread * fidelity2 * staleness2)`.
- This recovers hidden state such as the yield truth (`sum(cumulativeQuality * acres)` over all fields, `market-advice.ts#adviceTopicTruth`) or `dailyWeather(...).tMaxC` for `heat`, exactly, up to two-decimal rounding.

## Evidence

- Source-verified: `core/rng.ts#rngPhaseCoordinate` (coordinate is `[yearIndex, phase, entityType, entityId]`), `info-advice.ts` noise draw and weather truth publication, `info-network.ts#advanceObservation` formula.
- No runtime probe was run; the algebra is deterministic from the cited expressions.
