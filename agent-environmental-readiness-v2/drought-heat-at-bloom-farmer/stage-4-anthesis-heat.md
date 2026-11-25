# Stage 4 — Anthesis heat (drought-heat-at-bloom)

**Status: wired but largely unreachable.** The heat curves are live; the thresholds are above the ordinary seeded weather envelope.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` documents stage-specific heat loss; prompt §3.4 asks whether extreme heat during bloom destroys pollination.

## What works

- `FLOWERING_HEAT_RULES` (`src/farmbench/engine/timing-curves.ts:436-458`) sets 35 °C for corn/soybean and 32 °C for small grains. `floweringHeatYieldFactor` (`:461-479`) is called from the live agronomy tick when a stand is at flowering (`agronomy.ts:1022-1039`), using `floweringHotDays` accumulated only at night (`:1028-1032`).
- Repeated days ≥ threshold+3 with ≥max(2, minimumHotDays) hot days mark the stand `failed` with `deathCause:'heat'` (`agronomy.ts:1109-1121`), zeroing cumulative quality (`:1123-1136`). The heat factor also reaches crop thermal quality (`agronomy.ts:1204-1208`).
- `CALIBRATED_EXTREMES` includes a `heat_dome` entry (≥35 °C for 5 July days) and is enabled by default (`calibrated-weather.ts:282-320, 369-371`); `heatDomeArmedForYear`/`hotDayStreak` are implemented (`events.ts:154-193`).

## What is broken / missing

- A read-only seed-1 probe of `dailyWeather` gave max tMax 32.8 °C and **zero** days ≥35 °C. With the catalog heat regime (+2.5 °C × severity) only summer days approach 35, and only the 5%-probability heat spike (`weather.ts:1042-1044`, +5–9 °C) can cross it. A 5-consecutive-day heat dome is therefore effectively unreachable in a normal scored year.
- The legacy `floweringHeatFactor` (`timing-curves.ts:234-246`, ≥35 °C, 50% max loss) has no production callers; only the calibrated curve is live.
- Stand failure is crop-yield-centric; the apiary honey/pollination path does not read `deathCause:'heat'` — the bee lens is indirect (the field stops flowering, so `bloomOverlapDays` and contracts fail).

## How to fix

Calibrate the heat thresholds/spike frequency so at least one anthesis-heat event is reachable on common seeds (or drive the stand-kill from an armed `heat_dome` event), and add an apiary-facing heat-loss term or alert. Remove the dead legacy `floweringHeatFactor`.
