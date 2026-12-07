# Findings and fixes — dryland-water-stress farmer

Severity-ranked with exact file/symbol fixes. Static read only
(`verification.md`).

Tally: **Critical 0 · High 2 · Medium 3 · Low 2** (7 findings).

---

## W-01 · High · The `irrigated` flag is inert as water

- **Where:** `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` (lines
  166-181) and `#etWaterQualityCounterfactual` (lines 202-245); flag set at
  agronomy.ts:1934-1938.
- **What:** `irrigated` only selects a counterfactual that multiplies potential
  ET by 0.85. No water is added to `SoilState.waterMm`; no water right, acreage
  or cost is checked; any irrigation event in the year flips the whole season.
- **Why it matters:** the agent can believe it irrigated when nothing was
  applied, and the drought lens is silently rescued.
- **Fix:** either apply irrigation water through `updateSoilWithFlux` (and charge
  water rights/energy), or delete the irrigated branch from the yield factor and
  keep it purely diagnostic.
- **Test:** record one irrigation event and assert `soil.waterMm` increases; if
  removed, assert the factor equals the rainfed factor regardless of events.

## W-02 · High · `cropCoefficient` ignores the crop id

- **Where:** `src/farmbench/engine/weather.ts#cropCoefficient` (lines 1670-1676).
- **What:** returns `CROP_COEFFICIENT_STAGE_BANDS[stage]` only; `cropId` is
  unused. `lat.md/precision-agronomy.md` describes it as "scales ET by crop and
  stage", which it does not.
- **Fix:** multiply a per-crop Kc by the stage band, or rename to
  `stageEtBand(stage)` and update the docs.
- **Test:** two crops in the same stage return different coefficients (if crop-
  specific is intended).

## W-03 · Medium · Flat legacy channel can mask stage weighting

- **Where:** `src/farmbench/engine/agronomy.ts#etWaterQualityFactor`
  (`Math.min(legacyWaterQuality, kyFactor)`), with
  `src/farmbench/engine/soil.ts#waterStress` as the flat channel.
- **What:** `1 - waterStress` is stage-independent; `min` means the worse of the
  two dominates. Near wilting the flat channel is 0, so a flowering-stage dry
  spell cannot be punished more than a tolerant-stage one.
- **Fix:** use the Ky factor as the sole channel, or combine as
  `legacyWaterQuality * kyFactor`.
- **Test:** same ETa/ETm at `flowering` vs `vegetative` yields different factors.

## W-04 · Medium · Irrigated counterfactual is an arbitrary 15% ET discount

- **Where:** `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`
  (line 239, `etPotentialMm * 0.85`).
- **What:** the "irrigated" potential is a magic discount unrelated to applied
  water, soil water or crop demand.
- **Fix:** derive potential ET from actual soil water after real irrigation, or
  remove.
- **Test:** irrigated factor should approach 1 only when soil water is adequate.

## W-05 · Medium · Rainfed isolation is not enforced by the engine

- **Where:** `src/farmbench/engine/agronomy.ts` lines 1934-1938.
- **What:** isolation is an agent choice; an accidental irrigation event silently
  changes the season's water channel.
- **Fix:** add a run-config guard that forbids irrigation events and asserts none
  exist when the dryland lens is active.
- **Test:** config flag + event → run fails or event is rejected.

## W-06 · Low · Unmapped crops get no Ky effect

- **Where:** `src/farmbench/engine/yield.ts#waterStressCropIdFor` /
  `#waterStressKyDiagnostics`.
- **What:** unknown crops return `ky = 0`, `kyStageFallback = true`, so the Ky
  factor is 1 and only the flat channel applies.
- **Fix:** provide a documented default Ky (e.g. 1.0) rather than zero, and
  extend `WATER_STRESS_KY`.
- **Test:** an unmapped crop still reports a non-zero, labelled default.

## W-07 · Low · Late-stage deficit understated by the maturity Kc

- **Where:** `CROP_COEFFICIENT_STAGE_BANDS` (weather.ts, before line 1670) with
  `mature: 0.5`.
- **What:** potential ET is halved at maturity, shrinking the denominator and
  thus the deficit exactly during grain fill; the per-tick (÷4) deficit is not
  accumulated per stage.
- **Fix:** accumulate `ETa`/`ETm` per stage and apply Ky at stage exit; keep Kc
  physiological through grain fill.
- **Test:** a forced dry spell in grain fill reduces yield more than 1 tick's
  deficit would imply.
