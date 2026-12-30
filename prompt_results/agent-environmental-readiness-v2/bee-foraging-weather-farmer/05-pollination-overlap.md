# 5. Pollination overlap

**Lens question:** Does bad forage weather reduce pollination efficacy on
active contracts, and does it reach settlement?

**Verdict:** The live path works (`canonicalPollinationFactor` →
`forageWeatherFactor` → `pollinationFactor` → daily yield), but the
prompt-cited `pollinationForageWeather` helper is dead in `src/`.

## Design intent (docs)

- `lat.md/weather.md#Per-field weather and soil settlement` — the companion
  `canonicalPollinationFactor` is the shared pollination timing path; both
  the flowering-stage tick and harvest completion call it with the same
  effective hive count and field weather.
- `lat.md/livestock.md#Apiary` — `pollinationFactor` converts effective hives
  into crop benefit.
- `lat.md/precision-agronomy.md#Pest pressure` — spray timing around bloom is
  the adjacent risk; a bloom-time insecticide with foraging hives is an
  observation warning.

## Current implementation (source)

- `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  derives `forageWeather` with `forageWeatherFactor` and calls
  `pollinationFactor`.
- `src/farmbench/engine/bees.ts#forageWeatherFactor` uses a mean-temperature
  ramp, a rain factor and a wind factor; it is the weather term of
  `pollinationFactor`, which scales benefit by employee coverage and crop
  sensitivity (`1 ± 0.15 × sensitivity`).
- Callers:
  - `src/farmbench/engine/agronomy.ts` (flowering-stage tick, both field and
    per-zone),
  - `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor`,
  - `src/farmbench/engine/crop-zone-commit.ts`,
  - `src/farmbench/engine/observe-views.ts` (readout).
- The pollination factor lands in `pollinationFactor` of the daily quality
  input; `src/farmbench/engine/phenology.ts` records it and applies it to
  `biologicalYieldPerAcre` each day, so weather-gated pollination reaches
  yield settlement.
- `src/farmbench/engine/agronomy.ts#pollinationForageWeather` and
  `#resolvePollinationForageWeather` exist but have **no production caller**
  (only tests).

## Evidence

- `source-verified`: `canonicalPollinationFactor` is imported and called at
  `agronomy.ts:1435`, `agronomy.ts:2303`, `crop-completion-harvest.ts:237`
  and `crop-zone-commit.ts:773`.
- `source-verified`: `forageWeatherFactor` is called by
  `canonicalPollinationFactor` (`agronomy-field-weather.ts:21`).
- `source-verified` (dead-code check): `rg` over `src/` finds only the
  declaration of `pollinationForageWeather` and its own delegate
  `resolvePollinationForageWeather`; no production caller. Tests in
  `tests/unit/engine/bees.test.ts`, `agronomy.test.ts` and
  `agent-readiness-v2-crossfile.test.ts` still exercise it.
- `source-verified`: `pollinationFactor` is clamped to
  `[1 - 0.15*sensitivity, 1 + 0.15*sensitivity]` and maxima at the achieved
  coverage; a bad-weather `forageWeather = 0` flips the term to
  `1 - 0.15 * sensitivity` (a real yield-loss effect).
- `source-verified`: the flowering tick passes
  `precipMm: drought ? 0 : localWeather.precipMm`, so drought removes the rain
  penalty for pollination (intent documented in the helper).

## What works

- Weather genuinely reduces pollination service on flowering days and on
  harvest completion, and the effect is applied to settled biological yield.
- Effective hive count uses `effectiveHives` + rented contract hives, so a
  placed or contracted hive has a real service effect.

## Gaps

1. **`pollinationForageWeather` is dead in `src/`.** The prompt and the docs
   cite it as the pollination weather path, but production uses
   `canonicalPollinationFactor`. Keeping both creates a drift hazard: the dead
   helper has a `seed`/`day`/`drought` resolver that the live path does not
   use.
2. **Temperature curves diverge** between pollination
   (`forageWeatherFactor`, mean-temp ramp) and honey (`forageIndex`, banded).
3. **No contract-specific weather readout.** `inspect_contracts` does not
   expose the pollination factor a contract actually realized; agents must
   infer it from `get_field_status` / observation.

## Fixes

- Delete `src/farmbench/engine/agronomy.ts#pollinationForageWeather` and
  `#resolvePollinationForageWeather` (and `#pollinationForageGrade`) and
  retarget their tests to `canonicalPollinationFactor` / `forageWeatherFactor`;
  or, if the seeded resolver is still wanted, make
  `canonicalPollinationFactor` call `resolvePollinationForageWeather` so there
  is one path.
- Align the temperature term in `forageWeatherFactor` with
  `forageGateFactors` (see 03-flight-gating).
- Expose the realized pollination factor on the contract/field readout with
  `settled` basis when the contract settles.
