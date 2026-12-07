# Stage 3 - Leaf wetness

Do humidity and rain actually accumulate leaf-wetness hours rather than a
constant?

## What works

- `leafWetnessHours` is a real function of precipitation, temperature and
  humidity: rain hours are `min(24, precipMm*2.5)` and dew hours are
  `min(10, max(0,12-tMin)*humidity*1.5)`, bounded 0-24
  (`src/farmbench/engine/pests.ts:777-802`).
- It is called on the live path with the field's weather and humidity
  (`src/farmbench/engine/crop-zones.ts:1617-1626`), and the value is persisted
  onto the stand for later readers (`crop-zones.ts:1667`,
  `observability.ts:647`).

## What is broken or missing

- Rain and dew are combined with `Math.max`, not addition
  (`pests.ts:801`). A day with 2 mm of rain (5 wet hours) and a long humid night
  (10 dew hours) reports 10, discarding the rain. Canopy wetness hours should
  accumulate, so this systematically understates wetness on the very days that
  drive infection.
- The dew term can produce wetness on days with zero rain and moderate
  humidity whenever `tMin < 12`, so "wetness" is not distinguishable from
  "cool night" without the humidity value.
- `harvest-moisture.ts:354` passes the neutral humidity with no weather, so a
  drydown computation can invent dew hours from temperature alone.

## Fix

- Use a capped sum or a wetness-balance model instead of `max`.
- Require a humidity threshold (for example RH > 80) before dew accumulates.
- Pass the real day humidity into the harvest-moisture path.

## Regression scenarios

- Positive: rain 5h + dew 10h -> at least 10 and more than the rain-only value.
- Negative: a warm dry day returns 0.
