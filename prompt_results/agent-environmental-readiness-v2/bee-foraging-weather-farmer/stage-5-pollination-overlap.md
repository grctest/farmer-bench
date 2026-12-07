# Stage 5 — Pollination overlap

Does bad forage weather reduce pollination efficacy on active contracts, and does it reach settlement?

## What works

- **The live pollination path applies forage weather.** `canonicalPollinationFactor` (`src/farmbench/engine/agronomy-field-weather.ts`) derives `forageWeatherFactor({precipMm, tMinC, tMaxC, windMs})` and passes it into `pollinationFactor`. It is the shared path used by both the flowering-stage tick (`src/farmbench/engine/agronomy.ts`) and harvest completion (`src/farmbench/engine/crop-completion-harvest.ts`), so a placed hive has the same realised service at either gate.
- **Pollination-contract settlement is weather-scaled.** In the apiary settlement loop (`src/farmbench/engine/bees.ts`, around line 1627) `forageIndex` produces `forageScale = max(0.4, min(1, forage))`, which multiplies `feeFactor` and hence `settlementCents`. So poor flight weather reduces the pollination fee actually paid.
- **`forageWeatherFactor` suppresses on rain, wind and out-of-band temperature** (`0.25 + 0.75*clamp((mean-5)/20)`, `1 - 0.75*clamp(precip/20)`, `1 - 0.6*clamp((wind-3)/9)`).

## What is broken or missing for an AI agent

- **The prompt-cited `pollinationForageWeather` is a dead helper.** `pollinationForageWeather` (`src/farmbench/engine/agronomy.ts`) wraps `resolvePollinationForageWeather(...).factor`, but a scoped search finds no caller in `src/`. The live path is `canonicalPollinationFactor` (and the apiary settlement's `forageIndex`). An agent or maintainer reading the prompt/docs would test the wrong function. (Medium.)
- **Two forage models again:** settlement uses `forageIndex`, while agronomic pollination uses `forageWeatherFactor`; the same day can depress one more than the other.
- **The settlement floor is 0.4,** so even total grounding (forage 0) pays at least 40% of the fee factor, limiting the penalty from bad weather.

## Key references

- `lat.md/livestock.md#Apiary`, `lat.md/precision-agronomy.md`
- `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
- `src/farmbench/engine/agronomy.ts#pollinationForageWeather` (dead)
- `src/farmbench/engine/bees.ts` (contract settlement `forageScale`)
