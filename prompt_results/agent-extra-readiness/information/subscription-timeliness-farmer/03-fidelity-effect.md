# 03 — Fidelity effect

Question: does `subscriptionNoiseMultiplier` tighten actual readings once subscribed?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` states that
`[[src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier]]`
prices information services, multiplies active multipliers and clamps the
product to a 0.15 floor, and that
`[[src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier]]`
grants fidelity only to subscriptions covering that source id.

## Live caller chain

`subscriptionNoiseMultiplier` has live consumers (not a published helper with
no caller):

| Caller | Path | Effect |
|---|---|---|
| `scout_field_visit` | `info-economy.ts:770` → `scoutingSubscriptionMultiplier` → `createScoutingRecord` (`scouting.ts:251`) | scales scouting error and precision |
| `scout_field` (free walk) | `field-work.ts:863` → `scoutingSubscriptionMultiplier` | scales pest scouting noise |
| `get_advice` | `info-advice.ts:583` → `adviceSubscriptionMultiplier` (source kind + source id) → `fidelityMultiplier` (`info-advice.ts:592–601`) | scales advice noise, error band and delivered signal |
| `run_strip_trial` | `info-economy.ts:1069` → `subscriptionNoiseMultiplier(..., ['agronomy'])` | scales trial noise |
| `buildObservation` | `observe.ts:5641` | reports the combined multiplier |
| `get_subscriptions` | `info-economy.ts:685,693` | reports combined and per-source multipliers |

Source scoping is enforced by `coveredNoiseMultiplier` inside
`adviceSubscriptionMultiplier` (`info-subscriptions.ts:234–254`), so a
`weather_premium` subscription cannot tighten a `market_analyst` read.

## Runtime probe (seed 1)

`probes/probe-subscription-loop.seed1.out`:

**Scouting (agronomy subscription, `scout_field_visit`, focus `pest`)**

| Metric | Without | With `agronomy_service` |
|---|---|---|
| `subscriptionMultiplier` | `1` | `0.65` |
| observation precision | `0.45` | `0.643` |
| error band (weeds / insects / disease) | `0.103 / 0.077 / 0.064` | `0.067 / 0.05 / 0.042` |
| absolute error vs engine truth (weeds) | `0.068` | `0.044` |
| absolute error vs engine truth (insects) | `0.017` | `0.011` |
| absolute error vs engine truth (disease) | `0.011` | `0.007` |

The subscribed read is closer to the engine truth on every scouted key — not
just narrower metadata.

**Price advice (market news subscription, `market_analyst`, topic `price`)**

| Metric | Without | With `market_news` |
|---|---|---|
| `observationFidelity` | `0.5` | `0.325` |
| `errorBand` | `170.5` | `116.25` |
| observation value | `454.54` | `476.92` |

Fidelity is a tightening of the noise *distribution* (multiplier `0.5 → 0.325`),
not a deterministic error reduction per draw. On this fixed seed the realized
advice value moved to `476.92`; with the engine quote at `462`, the unsubscribed
draw happened to be closer (`|454.54 − 462| = 7.46` vs `|476.92 − 462| = 14.92`).
The paid guarantee is the tighter band/distribution, which is what the tool
publishes.

**Weather forecast (weather_premium)**

`probes/probe-subscription-variants.seed1.out`: `get_weather_forecast` returns
`bandDetail: 'coarse'` without the subscription and detailed central 80%
bands with it; `tMaxC` p10–p90 narrows `10.4–14.8 → 11.5–13.7`.

## Verdict

**Works.** `subscriptionNoiseMultiplier` is live through four call paths and
changes both the reported precision and the realized read. The source-scoped
`adviceSubscriptionMultiplier` correctly withholds fidelity from uncovered
sources (`weather_premium` does not tighten `market_analyst`, verified by the
existing unit test at
`tests/unit/entity-readiness/contractors-paid-weather-service.test.ts:335`).

## Evidence class

- `doc-verified` — `lat.md/information-programs.md#Sensors and subscriptions`.
- `source-verified` — `info-subscriptions.ts#subscriptionNoiseMultiplier`,
  `#adviceSubscriptionMultiplier`, `#scoutingSubscriptionMultiplier`;
  `info-economy.ts:770,1069`, `info-advice.ts:583`, `field-work.ts:863`,
  `observe.ts:5641`, `scouting.ts#scoutingObservation`.
- `runtime-probed` — `probes/probe-subscription-loop.seed1.ts`,
  `probes/probe-subscription-variants.seed1.ts` (seed 1).

