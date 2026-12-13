# Stage 2 - Planting gate

Question: does the frost-tender planting gate actually block or condition sowing, with the crop list reachable?

## Path

`tools/registry-work-order-planting.ts` resolves the gate:

1. The forecast is `dailyWeather(seed, clock.day).tMinC` when a seed is available; a caller `forecastMinC` is ignored and echoed (`ignoredForecast`).
2. The protected-structure buffer is added once through `protected-cultivation.ts#frostAdjustedForecastMinC`.
3. `water-rights.ts#frostPlantingGate` runs with `cropId`, the effective forecast and the caller's explicit `frostOverride`.

`frostPlantingGate`:

- returns ungated for a crop not in `FROST_TENDER_CROPS` (the 14 keys of `FROST_CROP_HARDINESS_C`);
- takes the threshold from `PLANTING_FROST_HARDINESS_C[cropId] ?? 2` (same table);
- gates when `effectiveForecast <= thresholdC`, with `failedStandRisk` 0.65 (severe, <= 0 C) or 0.3;
- requires an explicit override unless `override: true`, which returns a warning instead.

## What works

- The shared tender list and hardiness table are used here, so oats/barley (-5 C) are not gated like pumpkin (+2 C).
- The caller cannot clear the risk with a made-up forecast; the seeded value wins.
- The buffer is applied exactly once.
- The override is explicit and warning-labelled.

## Gaps

- The forecast is regional (`dailyWeather`), not the field microclimate, so a frost-pocket field can be planted into an unforecast frost (FC-05).
- The tender list and hardiness values are not published to the agent through any tool, so the gate's conditions are invisible except by trial (see stage 1).
- `FROST_HARDINESS_PROVISIONAL_CROP_IDS` marks flower and perennial entries as estimates, but the planting tool does not disclose that.

## Stage verdict

Blocking/conditioning: yes, functional. Crop list reachable by the engine, not by the agent.
