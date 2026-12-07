# Stage 1 — Orientation

Can the agent see, before committing a sale, the weather outlook, which animals are sale-ready, the processor pickup schedule and the channel terms?

## What works

- **Pickup schedule is visible per herd.** The livestock observation builds `nextProcessorPickup` from `state.scheduled` items of `kind: 'processing'` matching the herd's species, filters to items due on or after today, sorts by due ordinal, and publishes `processorPickupDue` with `id`, `dueDay` and `dueYearIndex` (`src/farmbench/tools/registry/foundation.ts`, around the `nextProcessorPickup` projection). This is the same scheduled list the Night pass mutates, so the readout cannot drift from the settlement queue.
- **Forward-looking pickup risk is exposed.** `processorPickupRisk` is derived for the same item from `weatherForStateRead` on the due day using the exact severity formula the Night outcome uses — `precipExcess = max(0,(precip-8)/20)`, `heatExcess = max(0,(tMax-32)/8)`, forced at `precip >= 28` or `tMax >= 35` (`src/farmbench/tools/registry/foundation.ts`, the `processorPickupRisk` IIFE). An agent sees `low` / `medium` / `high` ahead of the truck.
- **Weather and forecasts are first-class reads.** `dailyWeather` produces the seeded daily record and `forecastWeather` / `forecastWeatherWithConfidence` publish skill-limited outlooks with p10/p50/p90 bands (`lat.md/weather.md#Forecasts`, `src/farmbench/engine/weather.ts#forecastWeather`).
- **Sale-ready state is visible.** Herd observations carry `avgWeightKg`, `daysSinceBirth`, and the nutrition block's `readyForMarket` projection; the market-rhythm `manage_markets` `action: 'weight'` path can take a `herdId` and reads persisted average live weight and species, returning sell advice (`lat.md/events-markets.md#Market report rhythm`).

## What is broken or missing for an AI agent

- **The risk readout is an oracle, not a forecast.** `processorPickupRisk` calls `weatherForStateRead` for the due day, which returns the actual seeded weather, not the skill-limited `forecastWeather` an agent would have to plan around. An agent therefore gets perfect knowledge of pickup-day weather, which removes the planning-under-uncertainty the persona is supposed to exercise. (Low.)
- **No channel-terms readout before booking.** The processor discount schedule (miss penalty) is not surfaced anywhere in observation before a sale; the agent only learns `penaltyPct` after a miss. (Low.)
- **Risk is per-herd only.** There is no farm-level "pickups at risk this week" view; an agent managing many herds must poll each herd observation.

## Enabling tools

`manage_livestock` (`action: 'processor_queue'` reads queue), `manage_markets`, `get_weather`-class reads via the weather observation. All are reachable on the public surface.

## Key references

- `lat.md/weather.md#Daily weather`, `lat.md/weather.md#Forecasts`
- `lat.md/events-markets.md#Market report rhythm`
- `src/farmbench/tools/registry/foundation.ts` (`nextProcessorPickup`, `processorPickupRisk`)
- `src/farmbench/engine/weather.ts#forecastWeather`
