# Stage 4 — Nectar collection (bee-foraging-weather)

**Status: working.** Daily honey gain is weather-multiplied rather than a flat constant.

## Design intent

`lat.md/livestock.md#Apiary` says colonies forage and produce honey under weather and placement constraints; `lat.md/enterprise-economics.md#Apiary quality` prices the resulting honey.

## What works

- `updateColony` (`src/farmbench/engine/bees.ts:277-306`) computes `honeyKg = colony.honeyKg + nectarFlow × (population/10000) × (healthPct/100) × forageWeather`. The `forageWeather` multiplier is live state, not a default.
- The daily tick builds `nectarFlow` from the calibrated catalog (`daily_nectar_flow_kg = 0.08`, `apiary.json:16`) times placement factor, bloom multiplier and siting/water factors (`bees.ts:952-962`), and passes `forageWeather: forageIndex(...) × (1 - sitingHazard)` (`bees.ts:939-972`).
- On a blooming day with >5 mm rain, `forageIndex` is exactly 0 (`apiary-quality.ts:380`), so honey gain is zero for that tick; on optimal-temperature low-wind days the index is near 1 and gain is maximal. The full 181-day nectar season (`apiary.json:14-15`) is gated through `inNectarSeason` (`bees.ts:735-737, 953`).
- Winter ration consumption and starvation settlement are separate (`bees.ts:1075-1102`, `bees-winter-storage.ts:53-85`), so the weather multiplier acts only during the forage season as intended.

## What is broken / missing

- The honey response is continuous, so "zero" occurs only on driving-rain or out-of-band days; cold/windy days merely scale it. This is internally consistent with `forageIndex` but should be documented so the agent does not expect a binary gate.
- Colonies without a field seam skip the wildflower-gap multiplier (`bees.ts:913-938`), so their baseline honey gain ignores the calibrated bloom calendar.

## How to fix

Document the continuous response in `lat.md/livestock.md`; apply `apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR` unconditionally (not only inside the seam branch) if the bloom calendar is meant to gate all placed colonies.
