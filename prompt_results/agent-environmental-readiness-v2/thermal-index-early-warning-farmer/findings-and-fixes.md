# Findings and fixes - thermal-index early warning

Fresh source-only audit. Every finding is source-verified at file/symbol level
in the current tree. No runtime probe, dispatcher probe or live model provider
was run (RULES.md), so no finding claims a runtime outcome. Carried items were
re-checked against current source.

Summary: **1 High, 2 Medium, 3 Low**.

## TIE-01 - The broiler heat-window alert can throw past year end

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`
  broiler loop (`2890-2913`); `src/farmbench/engine/weather.ts#weatherForRunDay`
  (`1974-1986`), `#weatherForStateRead` (`2035-2065`), `#dailyWeather` (`374-381`)
- Why: the loop resolves `clock.day + offset` for offset 0..3 with
  `yearIndex: clock.yearIndex`. `dailyWeather` throws for a day above 365,
  `weatherForStateRead` swallows that and returns undefined, and
  `weatherForRunDay` then throws `RangeError`. On the last days of the year -
  guaranteed on day 365 - any broiler herd makes observation construction
  throw. The adjacent feedlot loop has the intended guard
  (`if (targetDay > 365) break`, `2918-2919`).
- Exact fix: mirror the feedlot guard, or resolve the target as an absolute day
  with year rollover:
  `const targetDay = clock.day + offset; if (targetDay > 365) break;` (or pass
  the rolled `day`/`yearIndex`).
- Regression, positive: with a broiler herd and a cold day 365,
  `buildObservation` completes and reports no hot window.
- Regression, negative: on days 1-362 hot-window detection is unchanged.

## TIE-02 - Two heat-danger rules disagree and the THI rule is dead

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-depth.ts#heatStressDanger`
  (`280-282`), `#heatStressThresholdForHumidity` (`274-277`),
  `#stressIsDangerous` (`298-305`), `HEAT_DANGER_THI` (`255`); readouts
  `observe-views.ts:3551-3568`, `foundation.ts:573-590`
- Why: `heatStressDanger` compares `THI(T,RH)` with `THI(32,RH)`, and the
  humidity term is identical on both sides, so it reduces exactly to
  `T >= 32`. `stressIsDangerous(thi, 'heat')` compares against the fixed 80.
  They disagree both ways: 30 C at 90% RH (THI ~84, danger by threshold, false
  by temperature), 32 C at 30% RH (THI ~78, false by threshold, true by
  temperature). Moreover no caller passes `'heat'` anywhere in `src/`, so the
  THI-80 rule is never used at runtime.
- Exact fix: pick one authority. Either publish
  `heatDanger: stressIsDangerous(thi, 'heat')` and document the THI-80 band, or
  keep the 32 C rule and remove/rename `HEAT_DANGER_THI` as advisory. If both
  are kept, label each with `basis: 'dry-bulb-32C' | 'thi-80'`.
- Regression, positive: for every (T, RH) pair the two published heat flags
  agree or are explicitly labelled.
- Regression, negative: at 32 C both rules still flag danger.

## TIE-03 - The thermal lens is a herd-state proxy and is not labelled as one

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts` lens entry
  (`1087-1093`), `herdLens` (`560-574`), `lensSpec` proxy default (`235-255`),
  `proxyLens` (`1540-1543`)
- Why: `thermal-index-early-warning-farmer` arms are `['warned','unwarned']` but
  the transform only patches herd health/value. It exercises no THI, wind
  chill, danger flag or response path, and it is not marked `proxy: true`, so a
  published counterfactual claims a thermal seam it does not test.
- Exact fix: mark the spec `proxy: true` (wrap in `proxyLens`) and rename the
  seam to say "herd health/value proxy", or implement a real arm that toggles
  the response (microclimate set vs unset) on the same seed. Keep the id stable.
- Regression, positive: the published lens either reports `proxy: true` or
  shows a NAV delta that depends on the response toggle.
- Regression, negative: unrelated lenses keep their hashes.

## TIE-04 - The danger booleans carry no enabling tool

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/tools/registry/foundation.ts` (`567-598`);
  `src/farmbench/engine/observe-views.ts` (`3548-3570`); contrast
  `src/farmbench/engine/observe-alerts.ts` (`3864`,
  `COLD_STRESS_DANGER: 'manage_livestock'`)
- Why: the readouts publish `heatDanger`/`coldDanger` without an `enablingTool`,
  while the notice map already knows the mitigation. The agent has to guess.
- Exact fix: add `heatEnablingTool: 'manage_livestock action:microclimate'` and
  `coldEnablingTool: 'manage_livestock action:shelter'` beside the flags
  (additive fields).
- Regression, positive: the herd readout names the mitigation next to a true
  danger flag.
- Regression, negative: payload consumers ignore the new fields; nothing else
  changes.

## TIE-05 - THI warning and heat-loss magnitude use different formulas

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-depth.ts#heatStressIndex`
  (`261-272`); heat loss
  `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (`261-289`) via
  `src/farmbench/engine/livestock-ration.ts#heatFactorForHerd`;
  `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`
  (`353-359`)
- Why: the warning index and the heat loss are separate formulas. Their
  triggers align at 32 C, but their magnitudes do not, so the published index
  cannot predict the loss it warns about.
- Exact fix: derive the heat-loss factor from the same THI (or publish the
  THI-to-intake-loss mapping and use it in both).
- Regression, positive: a rising THI monotonically raises predicted intake loss.
- Regression, negative: the 32 C trigger and the cold leg are unchanged.

## TIE-06 - Two forecast surfaces for the same heat-window alert family

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/observe-alerts.ts` broiler loop (`2894-2900`,
  `weatherForRunDay`) versus feedlot loop (`2920-2925`,
  `forecastWeatherWithConfidence`)
- Why: the broiler warning reads actual future weather while the feedlot
  warning reads the skill-limited forecast. One alert is truth-based and the
  other is forecast-based, so their reliability differs without being labelled.
- Exact fix: use `forecastWeatherWithConfidence` for both (clamped horizon) and
  mark the alert `forecastBasis`; keep truth reads for post-hoc checks.
- Regression, positive: both alerts match the forecast call for the same day.
- Regression, negative: with no broiler/feedlot herd nothing is emitted.

## Prior-run reconciliation

The earlier run's five findings were re-checked: TIE-01 to TIE-05 all still
reproduce. The prompt's "'no live caller' hypothesis is false" note is accurate:
`heatStressIndex`, `coldStressIndex` and `stressIsDangerous` are all invoked in
the tick, the readouts and breeding. TIE-06 is new.
