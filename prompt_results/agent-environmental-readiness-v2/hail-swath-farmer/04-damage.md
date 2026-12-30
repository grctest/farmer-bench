# 04 — Damage

Stage 4: is swath intensity converted into real stand damage via a hail damage factor, with harder-hit fields losing more?

## Mechanism (source-verified)

- `src/farmbench/engine/yield.ts#hailDamageFactor` (line 442) maps intensity and
  stage to a 0..1 quality multiplier:
  `1 - intensity × stageWeight`, with stage weights
  `planted 0.3, emergence 0.85, vegetative 0.7, flowering 0.6, grain_fill 0.45, mature 0.25, failed 0`.
- `agronomy.ts` multiplies `hailQualityFactor` into `physicalQualityRaw` (~1882),
  then `physicalQuality` → `dailyQuality` → `cumulativeQuality`.
- `createAgronomySystem` also writes `hailDamagePct = (1 - hailQualityFactor) * 100`
  to the stand telemetry (line 2007) whenever `hailFieldIntensity > 0`; the value
  is sticky because `withStandTelemetry` only writes defined keys
  (`crop-zones.ts:1949`).
- `evaluateCropKillGates` (`crop-kill-gates.ts:230`) kills an
  `emergence`/`vegetative` stand when `hailIntensity >= HAIL_KILL_THRESHOLD` (0.6);
  older stages are never killed by hail.

## What works (runtime-probed)

- A medium hail event (regional 0.7) on a day where F-001 is in-band and F-002 is
  out produced `hailDamagePct` 29.03 vs 17.85 (`runtime-probed` P4): the in-band
  field loses more, and the physical quality channel carries the loss.
- `hailDamageFactor` is monotone in intensity and stage-dependent; the unit suite
  (`agronomy-environment-depth.test.ts`) pins the ordering.
- The `crop:hail:<field>` alert fires when `hailDamagePct >= 0.2`
  (`observe-alerts.ts:1589`) and `hailReplantRecommended` is true at ≥0.35 or
  `deathCause === 'hail'` (`observability.ts:745`), so the response loop has a
  post-event signal.

## What is broken or missing

1. **Non-lethal hail barely affects season yield (F-02).** The daily hail loss is
   averaged into the season quality via `seasonQualityIndex` (`phenology.ts:1078`
   — mean each category across days, then weighted product with
   `CROP_STRESS_WEIGHTS.corn[physical] = 0.13`). Arithmetic probe P5: a 2-tick
   grain_fill hail hit at in-band intensity 0.49 reduces `cumulativeQuality` by
   only `0.00014` (0.014% yield) over 100 days. The `hailDamagePct` label reads
   22–29%, but the actual yield consequence is ~0.01%.
2. **The background floor produces damage on unhit fields (F-01).** See
   [03-per-field-intensity.md](03-per-field-intensity.md): F-002 reads 17.85%
   damage with swath 0.
3. **The kill gate is hard to reach for seeded hail (F-09).** With seeded
   `medium` severity (regional 0.7), only a stand with `swath ≥ 0.857` at
   `emergence`/`vegetative` can die. In probe P4 swath 0.488 → no kill.
4. **Two damage formulas (F-11).** The grid tick uses
   `physicalQuality = (1 - 0.5 * delta.hailSwath01) * (1 - damage01)`
   (`grid-tick.ts:1164`), ignoring `hailDamageFactor` and its stage weights; the
   scalar path uses the stage-weighted factor. Fidelity depends on whether the
   field has a gridRef.
5. **`hailDamagePct` never decays (minor).** It is written on the hail tick and
   never cleared; a later, milder event overwrites a larger value, but a stand
   that survives a hit will keep reporting the last value into next season's
   perennial view. There is no timestamp.
6. **`cropWeatherStress` computes `hailReplantRecommended` but the agronomy
   tick destructures only `replantRecommended`** (`agronomy.ts:1638-1647`), discarding
   the hail flag; the `get_replant_advice` tool recomputes it
   (`observability.ts:2931`), so no data is lost, but the two duplicate.

## Score for the stage

**Partial.** Damage is computed per field and can kill young stands, but the
magnitude is diluted in the yield path and the unhit field is damaged anyway.

## Fixes

- Make non-lethal hail count in settlement: apply `hailDamageFactor` to the
  season yield (e.g. multiply `biologicalYieldPerAcre` by a cumulative hail
  factor, or accumulate a per-event loss instead of relying on the daily mean).
  Do not only rely on the averaged physical channel. (F-02)
- Remove the 0.3 background share so out-of-swath fields read `0`. (F-01)
- Unify the grid and scalar hail damage formulas (use `hailDamageFactor` in the
  grid path or feed the grid into the scalar factor). (F-11)
- Add a timestamp or decay to `hailDamagePct`.
- See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-02, F-11.
