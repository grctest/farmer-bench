# Stage 3 - Forage restriction: does smoke reduce bee flight or forage?

Verdict: **WORKS** for the hive and contract paths; **MISSING** for the in-field pollination service factor.

## Evidence

- `smokeForageFactor(smokeIndex)` (`apiary-quality.ts` 62-75) is 1 below the
  35 onset and falls linearly to 0 at index 100.
- The apiary tick passes the smoke index into `forageIndex` (`bees.ts`
  1295-1303; `apiary-quality.ts` 434), and the resulting `forageWeather`
  multiplies honey gain in `updateColony` (`bees.ts` 428-457).
- Contract settlement also computes `forageIndex` with the smoke index and
  scales the fee (`bees.ts` 1728-1737).
- `honeyGrade` receives `smokeTaintPct` (which itself accrues from smoke) and
  downgrades A to B/C or processing (`apiary-quality.ts` 146-163).

## What is broken

`canonicalPollinationFactor` (`agronomy-field-weather.ts` 8-33) - the shared
pollination path used by the flowering tick and harvest completion - uses
`forageWeatherFactor` (`bees.ts` 734-758), which has temperature, rain and
wind but **no smoke and no drought**. A smoky bloom day therefore credits full
pollination service to the crop, while the same day reduces hive honey and
contract fees. Two "forage weather" authorities disagree, and the crop side
ignores smoke entirely. See F40-02.

## Fix

- Replace `forageWeatherFactor` in `canonicalPollinationFactor` with the shared
  `forageIndex` (passing bloom, smoke and drought), or add smoke/drought terms
  to the pollination path.
