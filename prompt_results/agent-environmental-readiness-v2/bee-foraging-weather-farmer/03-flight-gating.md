# 3. Flight gating

**Lens question:** Are flyable and non-flyable days actually distinguished by
the temperature bands, rain and wind gates?

**Verdict:** Works. The bands are live, ordered and consulted; driving rain
grounds the index to zero and cold, hot or windy days are discounted.

## Design intent (docs)

- `lat.md/weather.md#Daily weather` — seeded temperature, precipitation and
  wind feed the daily flight decision.
- `lat.md/livestock.md#Apiary` — colonies forage under weather constraints;
  the weather index is shared by settlement and readouts.
- `lat.md/environmental-systems.md` — run summary includes apiary effects under
  the weather system.

## Current implementation (source)

- `src/farmbench/engine/apiary-quality.ts#FORAGE_MIN_BLOOM_TEMP_C` = 12,
  `#FORAGE_OPTIMAL_MIN_TEMP_C` = 18, `#FORAGE_OPTIMAL_MAX_TEMP_C` = 32,
  `#FORAGE_MAX_BLOOM_TEMP_C` = 35 — ordered min < optimal-min < optimal-max <
  max.
- `src/farmbench/engine/apiary-quality.ts#forageGateFactors` prices each gate:
  - temperature: 0.2 outside `[12, 35]`, 1 inside `[18, 32]`, 0.65 between;
  - wind: 1 at ≤4 m/s, decaying to a floor of 0.2;
  - rain: 1 with no rain, falling to 0 at 5 mm;
  - `grounded = blooming && precipMm > 5` (driving rain grounds outright);
  - frost 0.7 when `tMinC < 2`; bloom 1 or `FORAGE_DEARTH_FLOOR` (0.3);
  - smoke via `smokeForageFactor` and drought via `droughtDesiccationFactor`.
- `src/farmbench/engine/apiary-quality.ts#forageIndex` returns 0 when grounded,
  otherwise the product of all gates (rounded to 0.001).
- `src/farmbench/engine/apiary-quality.ts#settlementForageIndex` calls
  `forageIndex` with `blooming: true` so settlement gates flight weather only
  (bloom is applied separately via `bloomMultiplier`).
- Callers: `createApiarySystem` (`src/farmbench/engine/bees.ts`),
  `apiaryObservationProjection`, `observe-views.ts#projectApiaryBlocks`,
  `manageBeesForageReport`.

## Evidence

- `source-verified`: band constants are exported and consumed only in
  `forageGateFactors`; no dead/duplicate band table.
- `runtime-probed` (seed `1`, days 80–260): 181 days — 29 grounded,
  108 optimal (index ≥ 0.75), 14 cold (`tMax < 12`), 0 hot (`tMax > 35`),
  8 windy (`wind > 8`); mean index 0.663, range 0–1.
- `runtime-probed` examples (seed `1`):
  - optimal day 80: `tMax 23.8`, `wind 4`, `precip 0` → index `1`;
  - grounded day 83: `precip 7.6` → index `0`;
  - cold day 246: `tMax 9.2`, `tMin -1.8`, `precip 0` → index `0.14`;
  - windy/rainy day 89: `wind 10.1`, `precip 8.2` → index `0`.

## What works

- Flyable vs non-flyable days are sharply distinguished: any day with
  `precipMm > 5` is 0, while an optimal day is 1.
- Cold, hot and windy days are discounted (0.14 on a 9.2 °C day).
- The same `settlementForageIndex` value is used by settlement and by the
  observation/readout projections.

## Gaps

1. **Honey and pollination use different temperature curves.**
   `src/farmbench/engine/bees.ts#forageWeatherFactor` (the pollination path)
   uses a smooth mean-temperature ramp `0.25 + 0.75 * clamp01((meanC - 5) / 20)`
   plus rain/wind terms, while honey uses the banded `forageGateFactors`.
   `src/farmbench/engine/agronomy.ts#pollinationForageGrade` claims "one forage
   curve ... so honey and pollination cannot disagree", which is inaccurate:
   e.g. `tMin 2 / tMax 8 / wind 12 / precip 5` gives honey index 0 but
   pollination factor ≈ 0.081.
2. **Additive vs multiplicative gating is not documented.** Gates multiply, so
   two mild penalties compound; only the `grounded` boolean is absolute.
3. **Rain gate uses a 5 mm hard stop while light rain still discounts.** This
   is intended per tests (`apiary-calibrated-forage.test.ts`), but the
   observation `rain` gate term (0.84 at 0.8 mm) is separate from it.
4. **Readout indices disagree on the bloom term.** Settlement and
   `get_observation` publish the weather-only index (bloom applied separately),
   while `manage_bees action=forage_report` multiplies by the bloom gate: on
   seed-1 day 1, observation showed `0.024` and `forage_report` showed `0.007`
   (= 0.024 × 0.3).

## Fixes

- Share one temperature curve: have `forageWeatherFactor` delegate its
  temperature term to `forageGateFactors`, or add a documented mapping from
  `tMinC/tMaxC` to the banded gate; update the
  `pollinationForageGrade` comment if the divergence is intentional.
- Document the compounding multiplicative gate semantics in
  `lat.md/weather.md` or `lat.md/livestock.md`.
