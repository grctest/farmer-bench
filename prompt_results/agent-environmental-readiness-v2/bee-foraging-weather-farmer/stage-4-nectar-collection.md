# Stage 4 — Nectar collection (bee foraging weather)

## Intent

`lat.md/livestock.md` intends daily honey gain to rise on optimal days and fall on cold, hot, wet or windy days.

## Verified implementation

- `bees.ts:1090-1098` computes `forageWeather = forageIndex({...})` each day per colony and passes it to `updateColony` as `forageWeather: forageWeather × (1 - sitingHazard)` (`:1123`). `source-verified`.
- Nectar flow itself is scaled by `daily_nectar_flow_kg × placementFactor × bloomMultiplier × (1 - sitingHazard) / 4 × water.nectarFactor` (`:1103-1113`), with `inNectarSeason`, queenright and non-rented gates. `source-verified`.
- Forage dearth beyond the grace tick drains health/population (`:1126-1134`). `source-verified`.

## Verdict

**Works.** The weather signal reaches the per-day honey-gain mutation through one live helper, not a flat constant.
