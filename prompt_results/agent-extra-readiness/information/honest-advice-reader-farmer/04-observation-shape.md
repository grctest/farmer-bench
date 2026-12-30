# 04 — Observation shape

## Scope

Trace `adviceObservation`; exactly which fields are published (accuracy, bias, absolute error) and which are concealed?

## Published shape

`AdviceObservation` (`src/farmbench/engine/info-network.ts:415-429`) and `adviceObservation` (`:432-478`) publish:

| Field | Meaning | Derived from truth? |
|---|---|---|
| `sourceId` | source id | no |
| `kind` | source kind | no |
| `value` | rounded noisy reported value | yes — `truth*(1+bias) + noise*(1-accuracy)*|truth|`, rounded to 2 dp |
| `errorBand` | coarse scale in reported units, `ceil(bound*4)/4` where `bound = (|bias| + (1-accuracy)) * max(1,|rounded|) * 1.5 * fidelity` and `fidelity = clamp(fidelityMultiplier, 0.15, 1)` | no — published parameters + rounded value only |
| `accuracy` | published accuracy | no |
| `bias` | published bias | no |
| `conflictOfInterest` | `sellsRecommendation` | no |

`errorBand` is **not** a realized absolute error: the code never reads the realized `|rounded - truth|` draw (see comment at `info-network.ts:451`). `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` (`:406`) floors the band so a paid fidelity multiplier cannot drive it to zero.

Concealed inside the observation object: `truth`, the noise draw, the raw fidelity multiplier (though `observationFidelity` is separately published in the `get_advice` response at `info-advice.ts:826`), and the staleness multiplier.

## What the tool publishes beside the observation

For price topics, `get_advice` additionally publishes `errorBandBeforeSensor` and `errorBandAfterSensor` (`info-advice.ts:830-843`), both derived from `adviceObservation` and neither encoding truth.

For weather topics, the `get_advice` response additionally includes:

- `sanitizedAdviceTopicData(weather)` (`info-advice.ts:848`): `coldIndex`, `coldThresholdC`, `coldRisk`, `storm`, `frostGate`, `frostRequiresOverride`, `frostQualityRisk`, `cropId`, `workWindowCode`, `enablingTool`.
- `forecast: publishedForecast(forecast, fidelityMultiplier)` (`info-advice.ts:852`): the full `WeatherForecast`, including the unperturbed `point`.

For `weather`, `cold`, `frost`, `forecast.point.tMinC` equals the `truth` argument passed to `adviceObservation`; for `weather`/`cold`, `coldIndex` equals the same `truth`; for `storm`, `topicData.storm` equals the boolean `truth`.

## Fixed-seed evidence (`--seed 1`)

Probe: `bun /tmp/probe-advice-seed1b.ts` (dispatcher, day 1, `extension_bulletin`):

- `cold` truth (engine forecast `tMinC` for day 2) = `2`; `observation.value` = `1.65`, `errorBand` = `0.5`; response `coldIndex` = `2`; `forecast.point.tMinC` = `2`.
- `weather` truth = `2`; `observation.value` = `1.65`; `coldIndex` = `2`; `forecast.point.tMinC` = `2`.
- `storm` truth = `false`; `observation.value` = `-0.2`; response `storm` = `false`.
- `heat` truth = `9.6`; `observation.value` = `7.91`; no truth-shaped side field (`forecast` not returned for `heat`).
- `frost` truth = `2`; `observation.value` = `1.65`; `forecast.point.tMinC` = `2`.

365-day handler scan (`bun /tmp/probe-advice-season-direct.ts`, seed 1, all 365 days of `cold`): `coldIndex === truth` **365/365**, `forecast.point.tMinC === truth` **365/365**, `observation.value === truth` only 3/365 (rounding coincidence), `|value - truth| <= errorBand` 365/365.

## Verdict for this stage

**The `adviceObservation` object itself is honest** — it contains no truth and its band is coarse and non-reconstructive. **The live tool response is not**: for four of the five weather topics it publishes the exact truth the observation was supposed to conceal. This also contradicts the `lat.md/providers.md#Fidelity and perturbation` promise that the tool view is a perturbation of hidden truth, not a copy of it.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 dispatcher; 365-day handler scan)
- Outcome: **finding** F1.

## Fix

- Do not return `coldIndex` or raw `forecast.point`; derive any published risk/verdict from the noisy `observation.value` or omit it.
- Keep only fields whose values are functions of the noisy observation and published parameters.
