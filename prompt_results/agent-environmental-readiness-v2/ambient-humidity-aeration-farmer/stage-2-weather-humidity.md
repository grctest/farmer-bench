# Stage 2 — Weather humidity

Question: does humidity actually vary with daily weather?

## Design intent

`lat.md/weather.md` defines seeded daily temperature, rain and humidity.

## What works (source-verified)

- `weather.ts#dailyWeather` (`:322`) produces seeded daily conditions; `relativeHumidityForDay` (`:416`) derives RH from that weather rather than a constant. The registry resolves air through `storageAirForDay` (`storage.ts:988`, echoes `ignoredArgs` at `:1015-1023`), so the public tool cannot be fed forged air.

## What is broken / missing for an AI agent

- Weather humidity is real at the tool boundary, but the underlying engine helper still accepts caller air (finding 1); only the registry enforces the seeded value.

## How to fix

Attest the air source inside `aerateGrainLot` so weather linkage holds on every call path.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: relativeHumidityForDay (:429) is derived from seeded daily weather.
