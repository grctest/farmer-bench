# Stage 4 — Nectar collection

Does daily honey gain rise on optimal days and fall on cold, hot, wet or windy days, or is it flat?

## What works

- **Weather multiplies honey gain.** `updateColony` (`src/farmbench/engine/bees.ts#updateColony`) computes `honeyKg += nectarFlow * (population/10000) * (healthPct/100) * (forageWeather ?? 1)`. The `forageWeather` passed in is `forageIndex({...}) * (1 - sitingHazard)` (`bees.ts`, the apiary daily loop around line 1200). So a rainy, windy, cold day scales the gain down and an optimal day scales it up.
- **Nectar flow is gated by season, queen status and reservation:** `nectarFlow` is zero outside the nectar season, when the colony is not queenright, or when it is rented out for pollination (`bees.ts`).
- **Water availability feeds the same flow** (`water.nectarFactor`), and drought dearth reduces bloom.
- **Bloom presence matters:** `bloomFactor = blooming ? 1 : FORAGE_DEARTH_FLOOR`, so a non-blooming day is much less productive.

## What is broken or missing for an AI agent

- **The gain is not zero on bad days** unless it is outside the season or not queenright; a cold, hot, wet or windy day only scales it (e.g. rain > 5 mm while blooming gives `forageIndex = 0`, but a non-blooming rainy day gives a partial score). This is defensible but means "punish bad weather" is a gradient, not a stop.
- **The weather factor is applied at the apiary loop level, not inside `updateColony` from weather directly**; a caller of `updateColony` that omits `forageWeather` gets a flat gain, so the weather coupling depends on the one call site.
- **No per-day attribution** of how much honey was lost to weather, so the agent cannot see the cost of a dearth in the observation.

## Key references

- `lat.md/livestock.md#Apiary`, `lat.md/weather.md`
- `src/farmbench/engine/bees.ts#updateColony` (daily loop `forageIndex` + `nectarFlow`)

## Note on `createApiarySystem`

`createApiarySystem` assembles the daily apiary pass; the colony mutation above is the weather-relevant part of that pass. The weather signal is wired into the per-day honey-gain mutation through the `forageWeather` argument shown here.
