# Heat-dome extreme farmer — agentic readiness (original v2 audit)

**Verdict: Partially ready.** Core gap: the dome is now catalogued, probability-armed and temperature-triggered with an outlook tool, but its calibrated 5–10 %/day impact band and compounding do not reach crop settlement, the 5-day ≥35 °C trigger is rarely reachable without a hot regime, and no fixed-seed scenario proves a dome changes NAV.

Lens: a catalogued multi-day heat dome — trigger bands, return intervals and impact bands reshaping a season. Fixed seed `1` (analysis only; no live model provider). Runtime dispatcher probes were blocked by injected `EIO reading src/**` faults; findings are source-verified plus the committed reference artifact.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Exposed/reachable; regime, armed flag, trigger band and streak visible.
- [stage-2-catalog-and-probability.md](stage-2-catalog-and-probability.md) — Catalogued at 1-in-6 with enabled pack; draw uses calibrated probability.
- [stage-3-trigger.md](stage-3-trigger.md) — Real 5-day ≥35 °C trigger and 6-day event, but physically rare.
- [stage-4-impact-bands.md](stage-4-impact-bands.md) — Band is reporting-only; crop loss comes from temperature-driven heat curves.
- [stage-5-compounding.md](stage-5-compounding.md) — Factor computed/persisted/exposed; not applied to crop heat loss for a dome.
- [stage-6-settlement.md](stage-6-settlement.md) — Generic heat reaches bushels/NAV; dome band and crop indemnity do not.
- [stage-7-profit.md](stage-7-profit.md) — Weak `heat_dome_response` driver; seed 1 unprofitable; no dome-vs-control NAV proof.

## Key design docs

`lat.md/events-markets.md#Events`, `#Event magnitude and breadth`, `lat.md/weather.md#Climate regimes`, `#Daily weather`, `lat.md/validity.md#Calibration and performance`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Info, compliance, and systems`.

## Key symbols

`calibrated-weather.ts#CALIBRATED_EXTREMES`, `#extremeEnabled`, `#extremeAnnualProbability`, `#extremeSeverityMidpoint`, `#DEFAULT_ENABLED_EXTREME_PACK`, `events.ts#heatDomeArmedForYear`, `#hotDayStreak`, `#createEventSystem`, `#compoundEventFactor`, `events-breadth.ts#EVENT_MAGNITUDES`, `#eventLossCents`, `weather.ts#applyClimateRegime`, `#climateRegimeForYear`, `observe.ts#buildObservation`, `registry/events.ts#get_extreme_outlook`.

## What works

`heat_dome` is a real catalog event (`trigger: 'temperature'`, `annual_probability: 0.1667`, `duration_ticks: 24`) armed by `extremeAnnualProbability('heat_dome')` and gated by an enabled extreme pack; it fires when `hotDayStreak === 5` with `tMaxC >= 35` (`events.ts:154-193,242-312`). `get_extreme_outlook` exposes trigger, interval, armed flag, streak and band (`registry/events.ts:91-144`); `buildObservation` publishes `weather.heatDome` and climate regime/pack (`observe.ts:925-942`, `observe-views.ts:989-1051`). Year-zero climate is no longer forced neutral (`weather.ts:710-740,890-934`). `compoundEventFactor` is computed and stored on events (`:348-357`).

## What is broken

The dome's `cornPollinationLossPerDay` band is read only by the outlook tool/calibration report, not by agronomy; compound factor does not amplify crop loss for a dome; `heat_dome_response` doubles a shock multiplier that the dome draw ignores; no crop heat indemnity keyed to `heat_dome`; 5-day ≥35 °C trigger is effectively unreachable without a hot/drought regime; no published dome-vs-control NAV proof.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and fix order.
