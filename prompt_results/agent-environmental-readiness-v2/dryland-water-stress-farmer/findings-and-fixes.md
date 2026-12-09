# Findings and fixes — dryland-water-stress farmer

Severity-ranked with exact file/symbol fixes. Static read only
(`verification.md`).

Tally: **Critical 0 · High 2 · Medium 3 · Low 2** (7 findings). After the enhancement pass: High 2 · Medium 4 · Low 2 (NEW-01 added).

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
- Re-verified: `agronomy.ts:166-181`, `:202-245`, `:1934-1947` (source-verified).

## W-02 · High · `cropCoefficient` ignores the crop id

- **Where:** `src/farmbench/engine/weather.ts#cropCoefficient` (lines 1670-1676).
- **What:** returns `CROP_COEFFICIENT_STAGE_BANDS[stage]` only; `cropId` is
  unused. `lat.md/precision-agronomy.md` describes it as "scales ET by crop and
  stage", which it does not.
- **Fix:** multiply a per-crop Kc by the stage band, or rename to
  `stageEtBand(stage)` and update the docs.
- **Test:** two crops in the same stage return different coefficients (if crop-
  specific is intended).
- Re-verified: `weather.ts:1670-1676` - `cropId` is accepted but unused (source-verified).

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
- Re-verified: `agronomy.ts:174-180` (`Math.min`), `soil.ts:667-674` (stage-independent `waterStress`) (source-verified).

## W-04 · Medium · Irrigated counterfactual is an arbitrary 15% ET discount

- **Where:** `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`
  (line 239, `etPotentialMm * 0.85`).
- **What:** the "irrigated" potential is a magic discount unrelated to applied
  water, soil water or crop demand.
- **Fix:** derive potential ET from actual soil water after real irrigation, or
  remove.
- **Test:** irrigated factor should approach 1 only when soil water is adequate.
- Re-verified: `agronomy.ts:236-241` (`etPotentialMm * 0.85`) (source-verified).

## W-05 · Medium · Rainfed isolation is not enforced by the engine

- **Where:** `src/farmbench/engine/agronomy.ts` lines 1934-1938.
- **What:** isolation is an agent choice; an accidental irrigation event silently
  changes the season's water channel.
- **Fix:** add a run-config guard that forbids irrigation events and asserts none
  exist when the dryland lens is active.
- **Test:** config flag + event → run fails or event is rejected.
- Re-verified: `agronomy.ts:1934-1938` - isolation is inferred from events, never enforced (source-verified).

## W-06 · Low · Unmapped crops get no Ky effect

- **Where:** `src/farmbench/engine/yield.ts#waterStressCropIdFor` /
  `#waterStressKyDiagnostics`.
- **What:** unknown crops return `ky = 0`, `kyStageFallback = true`, so the Ky
  factor is 1 and only the flat channel applies.
- **Fix:** provide a documented default Ky (e.g. 1.0) rather than zero, and
  extend `WATER_STRESS_KY`.
- **Test:** an unmapped crop still reports a non-zero, labelled default.
- Re-verified: `agronomy.ts:189-200`, `:215-227`; `yield.ts:222-246` (unmapped ids return `undefined`) (source-verified).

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
- Re-verified: `weather.ts:1661-1668` (`mature: 0.5`), `agronomy.ts:1943-1945` (per-tick `÷4`) (source-verified).

---

## New findings (enhancement pass)

## NEW-01 · Medium · Crop coefficient scales potential ET but not actual ET or soil depletion

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/agronomy.ts:1943-1945` (ETm includes `cropKc`) vs `src/farmbench/engine/agronomy-field-weather.ts:321-323` (soil ET uses bare `et0Mm`) and `src/farmbench/engine/spatial/grid-tick.ts:708,1228` (`dayEt0Mm: local.et0Mm`).
- **What:** the Ky deficit is `ETa/ETm` where `ETm = et0Mm * drought * cropKc / 4`, but the actual ET that depletes `SoilState.waterMm` is `min(availableWater, et0Mm * drought / 4)` - the crop coefficient is never applied to actual ET or to the soil-water demand. `ETa` is therefore reference-crop evaporation, not crop ET, and the ratio is biased by `1/Kc`: low-Kc stages (emergence 0.35) mask stress, high-Kc stages (flowering 1.15) exaggerate it.
- **Why it matters:** the stage-weighted Ky is the lens's core mechanic; a Kc-dependent bias means the "stage-weighted deficit" is partly an artifact of the stage band rather than of water supply. It is adjacent to W-07 (maturity Kc shrinks the denominator) but distinct: W-07 is about the Kc value, this is about applying Kc to only one side of the ratio.
- **Fix:** pass the crop demand `et0Mm * drought * cropKc` into `updateSoilWithFlux` (and `dayEt0Mm` in the spatial kernel) so actual ET is limited against the same demand, or compute `ETa` explicitly as `min(waterSupply, ETm)` and use that in the ratio. Keep one Kc authority shared by the soil flux and the Ky ratio.
- **Test (positive):** with ample soil water, `ETa/ETm` is 1 for every crop and stage (today it is `min(1, 1/Kc)`).
- **Test (negative):** at fixed soil water and ET0, the Ky factor for two crops with different Kc but the same Ky stage is unchanged after the fix; no change to the rainfed/isolation branch.

---

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| W-01 | High | Confirmed | High |
| W-02 | High | Confirmed | High |
| W-03 | Medium | Confirmed | Medium |
| W-04 | Medium | Confirmed | Medium |
| W-05 | Medium | Confirmed | Medium |
| W-06 | Low | Confirmed | Low |
| W-07 | Low | Confirmed | Low |
| NEW-01 | - | New (Kc applied to ETm but not ETa/soil demand) | Medium |

Counts: confirmed 7, corrected 0, invalidated 0, new 1. Runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| W-01 | High | OPEN | `agronomy.ts:165-180`, `:1952-1956`: irrigation events only flip the 0.85 ET counterfactual; no water is added to `SoilState.waterMm`. |
| W-02 | High | OPEN | `weather.ts:1670-1676`: `cropId` is still accepted but unused; stage band only. |
| W-03 | Medium | OPEN | `agronomy.ts:174-180` still composes `Math.min(legacyWaterQuality, kyFactor)` with the stage-independent `waterStress` channel. |
| W-04 | Medium | OPEN | `agronomy.ts:235-240` still uses `etPotentialMm * 0.85` as the irrigated counterfactual. |
| W-05 | Medium | OPEN | Rainfed isolation is still inferred from events (`agronomy.ts:1952-1956`); no run-config guard forbids irrigation. |
| W-06 | Low | DUPLICATE `prompt_results/entity-readiness/crops/pumpkin#PK-03` | Same unmapped-crop Ky fallback (`yield.ts:222-246`); pumpkin PK-03 is the canonical instance. |
| W-07 | Low | OPEN | `weather.ts:1661-1668` still has `mature: 0.5`; ET is still applied per tick (`agronomy.ts:1962-1963`). |
| NEW-01 | Medium | OPEN | `agronomy.ts:1962-1963` includes `cropKc` in `ETm` while soil ET (`agronomy-field-weather.ts:321-323`; `spatial/grid-tick.ts:708`) uses bare `et0Mm`. |
<!-- closure-pass:end -->
