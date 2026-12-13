# Stage 4 - Observation shape

Verdict: **works** for the observation record itself; one raw read record is
republished in the no-source response.

## What the stage promises

`adviceObservation` publishes exactly accuracy, bias and a coarse absolute error
scale, and conceals the hidden truth.

## What the code does

- `src/farmbench/engine/info-network.ts#AdviceObservation` (419-432) has seven
  fields: sourceId, kind, value, errorBand, accuracy, bias,
  conflictOfInterest. There is no `truth` field and no realized-error field.
- `adviceObservation` (445-484) computes
  `value = truth*(1+bias) + noise*(1-accuracy)*|truth|`, rounds to 2 decimals,
  and derives `errorBand` from `(|bias| + spread) * max(1,|rounded|) * 1.5 *
  fidelity`, bucketed to 0.25 and floored by
  `MIN_ADVICE_ERROR_BAND_MULTIPLIER` = 0.15 (404, 465-474). The code comment at
  463-464 states it is never the realized `|rounded - truth|`.
- The tool returns this record as `observation` (info-advice.ts:799) and never a
  truth field. For a delivered signal it returns `value`/`errorBand` from the
  stored observation (info-advice.ts:315-341).
- `truthObservedAt` (info-advice.ts:321-323) names only the request day of a
  snapshotted truth, not the value.
- One asymmetry: the no-source branch returns the raw retained reads,
  `activeAdviceReads(info.adviceReads, current)` (info-advice.ts:405). An
  `AdviceRead` carries `value`, `errorBand`, `minTempC` and a dealer
  `recommendation` (`src/farmbench/engine/info-state.ts#AdviceRead`,
  174-189). `minTempC` is the forecast point that also seeds weather advice; it
  is public through `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:496`),
  so this is not a hidden-truth leak, but it bypasses the sanitized projection
  used by `buildObservation` (observe.ts:3471-3508).

## What works

- No truth or noise field is published anywhere on the observation shape.
- The band is a function of published parameters and the reported value, not of
  the realized draw.

## Notes

- See [findings-and-fixes.md](findings-and-fixes.md) AD-03 for the `errorBand`
  documentation inconsistency.
- Runtime: **not re-probed**.
