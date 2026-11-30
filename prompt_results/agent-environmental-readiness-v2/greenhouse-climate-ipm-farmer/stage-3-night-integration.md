# Stage 3 — Night integration

Purpose: check outside weather actually drives inside humidity. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather`/`#Field weather` and `crops.md#Greenhouse climate and IPM` (78% threshold). [committed-artifact]

## Source verification

- `greenhouse-climate.ts:349-370` reads `dailyWeather(seed, day)`, exchanges RH at 0.35 vent / 0.12 otherwise and clamps 30..98.
- `weather.ts:322,392` `dailyWeather` publishes `relativeHumidityPct`.
- `greenhouseDiseaseFactorForDay:215-235` applies the same exchange to disease pressure.

## Runtime probe

- Day 300 outside RH 83.5 with inside 85 -> factor 1.341 (closed) / 1.324 (vent); day 120 RH 62.1 -> closed 1.213, vent 1.000. Crossing 78% is observable. [runtime-probed]

## What works

Humidity drift is seeded, persisted and priced through disease pressure; controller faults add +6 humidity while active.

## What is broken or missing for an AI agent

No distinct gap at this stage; the cash-guard skip (M1) is the only night-side cost hole.

## How to fix

See M1 for the unpaid-energy notice.

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: advanceGreenhouseNight (:313) blends outside RH and allows drift past the mould threshold; no change this pass.
