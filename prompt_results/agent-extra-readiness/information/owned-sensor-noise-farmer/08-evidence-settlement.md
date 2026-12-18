# Stage 8 — Evidence and settlement

**Question:** does the fixed-seed A/B show an advice/decision change plus correct scoring, or is the purchase cosmetic?

## Evidence standard and constraint

The operator forbade running tests and the fixed-seed dispatcher probe. **Runtime behavior was not re-probed.** This stage therefore relies on static file/symbol evidence: each claim below cites a live caller chain (caller → callee) in the current checkout. No committed seed-1 A/B artifact for sensor purchase was found in the workspace.

## Static A/B (seed-1, derived from source, not executed)

Both arms share the same seeded draws: `sensorIrrigationAdvice` draws `uniform(seed, 'sensors', current.day, rngPhaseCoordinate(yearIndex, 'morning', 'moisture', fieldId), 0)` (`src/farmbench/engine/sensor-irrigation.ts` lines 246–252), and `forecastWeather` draws on the `weather` stream. Buying a sensor changes only the multiplier inputs, not the seed or stream.

| Step | No purchase | After `buy_sensor` (seed 1) |
|---|---|---|
| `advisedMm` | `noise = 1` → `errorMm = ±12 mm` → deficit from unfiltered reading | `noise ≤ 0.62` for a probe → narrower `errorMm` → different `advisedMm`/`confidencePct`; `schedule_irrigation` books `mm = advisedMm` work order (`crop-animal-expansion.ts:312–332`) |
| `get_weather_forecast` bands | `sensorMultiplier = 1` → unmodified `forecastInterval` | `tightenForecastInterval(..., 0.5)` for a weather station (`observe.ts:540–583`), halved band |
| `get_advice` bands | sensor factor 1 | sensor factor folded into `fidelityMultiplier` → `publishedForecast` narrows bands (`info-advice.ts:545–608`) |
| NAV | cash unchanged, `sensors` bucket 0 | cash debited `costCents`, `sensors` bucket `+costCents` (`scoring.ts:817,905,964`); forced basis applies 0.5 haircut (line 1067) |

Conclusion from static evidence: **the purchase is not cosmetic.** It changes a priced irrigation work order, narrows two tool-visible forecast bands, and lands in a reconciled NAV bucket. The decision impact is real state mutation at `createIrrigateWorkOrder` → `assertIrrigationOrderGates`, not an advisory notice.

## What is broken or missing

- **L4 (Low): no committed paired evidence artifact.** `lat.md/scoring.md#Evidence and counterfactual lanes` commits careful-versus-control counterfactuals on a fixed seed for 24 persona lanes, but no sensor A/B is present (`docs/reference/scripted-year-baseline.json` holds 120 environmental lenses and 3 reference attempts, none for sensors). Without a seed-1 paired run, the exact `advisedMm` delta and NAV delta for a purchase are not published, so a regression that breaks the fidelity chain would not be caught by committed evidence.
- **F2 (Medium): the most visible band does not move.** The always-on observation `weather.forecastBand`, `forecastOutlook` and field `weatherOutlook.band` stay at unowned-sensor width (`observe-views.ts#forecastBandDay` → `observe-alerts.ts#publishedForecastBand`), so an agent relying only on its status view would observe no fidelity change from a weather station. See `06-forecast-confidence.md`.
- **F3 (Medium): no cross-store invariant**, so a future transform could keep NAV while losing advice fidelity. See `03-ownership-state.md`.

## How to fix

1. Add a scripted seed-1 A/B (purchase vs no purchase) that records `advisedMm`, `confidencePct`, `get_weather_forecast` band widths, `get_advice` bands and both NAV bases, and commit it alongside the other counterfactual artifacts. Derive it from the same fixed-seed dispatcher the benchmark uses; do not add a second settlement multiplier.
2. Apply the fixes in `06-forecast-confidence.md` and `03-ownership-state.md` before publishing the artifact, so the A/B demonstrates the change on every surface the agent reads.

## Doc cross-reference

`lat.md/scoring.md#Evidence and counterfactual lanes` requires committed careful-versus-control evidence on a fixed seed; that practice is not extended to the owned-sensor lens. `lat.md/providers.md#Fidelity and perturbation` guarantees observability changes what the model sees, never canonical state — the sensor loop respects this (multipliers are observational inputs; purchases are real cash/NAV mutations).
