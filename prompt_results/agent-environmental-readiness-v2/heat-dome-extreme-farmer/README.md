# Heat-dome extreme farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready.** The dome is catalogued, probability-armed, staged in observation and can be stamped with a compound factor, but its five-hot-day trigger never occurs on the shipped seeds, `applyClimateRegime` does not inject a dome (only generic regime shifts and a heat spike), and its calibrated impact bands do not reach crops.

Lens: a catalogued multi-day heat dome — trigger bands, return intervals and impact bands reshaping a season. Persona: fixed seed `"1"`, 365-day tool-call season, no live provider. `[source-verified]` = current-tree evidence; `[runtime-probed]` = probes run with Node 26 type-stripping (no `bun`). No source, `lat.md/`, golden or reference artifacts changed.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Regime, trigger bands and armed status are observable.
- [stage-2-catalog-and-probability.md](stage-2-catalog-and-probability.md) — Magnitude band and 1-in-6 interval defined; armed only on seed 3.
- [stage-3-trigger.md](stage-3-trigger.md) — Five-day ≥35 °C streak never occurs; dome cannot fire.
- [stage-4-impact-bands.md](stage-4-impact-bands.md) — Severity bands are published but have no crop consumer.
- [stage-5-compounding.md](stage-5-compounding.md) — `compoundFactor` is stamped but only prices notices/asset loss, not crop stress.
- [stage-6-settlement.md](stage-6-settlement.md) — No dome-specific bushel/revenue path; only the generic flowering-heat kill.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a 160-vs-40 bu/ac injection.

## Key design docs

`lat.md/events-markets#Events`, `lat.md/events-markets#Event magnitude and breadth`, `lat.md/weather#Climate regimes`, `lat.md/validity#Calibration and performance`, `lat.md/tool-catalog#Observation and memory`, root `README.md`.

## Key symbols

`calibrated-weather.ts#CALIBRATED_EXTREMES`, `#extremeEnabled`, `#extremeAnnualProbability`, `#extremeSeverityMidpoint`; `events-breadth.ts#EVENT_MAGNITUDES`, `#eventMagnitude`; `events.ts#hotDayStreak`, `#heatDomeArmedForYear`, `#createEventSystem`, `#compoundEventFactor`; `weather.ts#applyClimateRegime`, `#weatherForRunDay`; `observe-views.ts#projectWeatherView`.

## What works (source-verified)

`heat_dome` is catalogued with trigger, 1-in-6 return interval and severity bands (`calibrated-weather.ts:313-321`); magnitude band 0.7–1.3 (`events-breadth.ts:20`); armed-by-probability and streak trigger are implemented (`events.ts:163-194,322-327`); observation publishes `heatDome.armed/hotDayStreak/triggerTempC/requiredHotDays` (`observe-views.ts:1443-1501`); overlapping hazards receive a bounded `compoundFactor` (`events.ts:411-415`).

## What is broken (source-verified / probed)

`[runtime-probed]` best streak of consecutive tMax ≥35 °C is 0 on seeds 1–3 (max 32.8/33.2/33.6), so the dome never arms into an event even though seed 3 rolls "armed". `applyClimateRegime` applies only regime multipliers and a summer heat spike, not a multi-day dome. `extremeSeverityMidpoint` and the dome's `cornPollinationLossPerDay` band have no crop consumer; `compoundFactor` reaches only `eventLossCents`/notices. See [findings-and-fixes.md](findings-and-fixes.md).
