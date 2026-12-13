# Stage 3 - Flight gating

`forageIndex` and the min/max/optimal temperature bands plus rain and wind
suppression - are flyable and non-flyable days actually distinguished?

## What works

- `forageIndex` (`apiary-quality.ts:398-445`) is a real 0..1 gate: driving rain
  above 5 mm returns 0, temperature outside 12-35 C scores 0.2, 18-32 C scores
  1, in-between scores 0.65, wind falls from 1 below 4 m/s, rain linearly
  discounts to 0 at 5 mm, frost below 2 C takes 0.7, and bloom dearth, smoke and
  drought multiply further.
- The bands are ordered and live: `FORAGE_MIN_BLOOM_TEMP_C` = 12,
  `FORAGE_OPTIMAL_MAX_TEMP_C` = 32, `FORAGE_MAX_BLOOM_TEMP_C` = 35
  (`apiary-quality.ts:29-42`), and all three are consumed by the forage path.
- The apiary system calls it daily with real weather
  (`bees.ts:1082-1087, 1295-1304`), so the index is not dead.
- The index is also published in the observation (`observe-views.ts:3795-3805`).

## What is broken or missing

1. **A second, weaker weather model scores pollination.** `forageWeatherFactor`
   (`bees.ts:734-764`) has no hard rain stop (10 mm still ~0.63), a linear
   mean-temperature ramp from 5 C, and a different wind curve, while
   `forageIndex` is the honey authority. The same day can yield no honey but
   near-full pollination (F32-02). Severity: Medium.
2. **Band edges are discontinuous.** 11.9 C scores 0.2 but 12.1 C scores 0.65;
   35.1 C scores 0.2 with no taper to zero - a 5 C overshoot is as bad as 50 C.
3. **Heavy rain only zeroes when blooming.** `if (input.blooming && precipMm > 5)
   return 0` - the condition is redundant today (rain score is already 0 at
   5 mm) but encodes the wrong rule: flight is grounded by rain regardless of
   bloom.
4. **Stale comment.** The `FORAGE_OPTIMAL_MAX_TEMP_C` comment says
   `FORAGE_MAX_BLOOM_TEMP_C` is 38 C; it is 35 (F32-07). Severity: Low.

## Fixes

- Have `canonicalPollinationFactor` call `forageIndex` (or one shared
  `flightabilityForWeather` helper) so honey and pollination share one band,
  rain and wind authority.
- Add taper bands at the temperature edges.
- Make the rain stop independent of bloom.
- Correct the comment to 35 C.
