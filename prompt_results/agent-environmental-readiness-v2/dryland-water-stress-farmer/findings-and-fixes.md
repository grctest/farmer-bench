# Findings and fixes

Severity-ranked, source-only findings for the dryland water-stress lens. No runtime probe
was run.

---

## D-1 - [High] Crop Kc scales potential ET only; soil ET uses reference et0

**Where:** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
(passes `et0Mm = et0 * droughtMultiplier / 4` to
`src/farmbench/engine/soil.ts#updateSoilWithFlux`) versus
`src/farmbench/engine/agronomy.ts#createAgronomySystem`
(`etPotentialMm = et0 * droughtMultiplier * cropKc / 4`), with
`src/farmbench/engine/weather.ts#cropCoefficient` and
`src/farmbench/engine/yield.ts#etDeficitYieldFactor`.

**What happens:** Actual ET removed from the soil is capped by reference `et0/4`; the
denominator of the ET ratio is `et0 * Kc / 4`. At `Kc = 1.15` (flowering) the ratio
cannot exceed 0.87 even with unlimited soil water, so corn at VT_R1 (Ky 1.5) loses
about 19.5% yield on a wet field. At `Kc = 0.35` (emergence) the ratio is capped at 1,
so no deficit can form. The Kc thus shifts the deficit by stage instead of describing
crop demand consistently.

**Exact fix:** Use one demand basis. In `settleFieldWeatherAndSoil`, compute the stand
Kc (`cropCoefficient(field.cropStand?.cropId, field.cropStand?.stage)`, 1 without a
stand) and pass `et0Mm: (localWeather.et0Mm * (drought ? 1.5 : 1) * cropKc) / 4` to
`updateSoilWithFlux`, so both ETa and ETm scale by Kc. Alternatively, drop `cropKc`
from `etPotentialMm` and document Kc as a water-uptake-only coefficient. Do not do
both.

**Positive regression scenario:** a well-watered field at flowering has ETa/ETm ~ 1
(within the supply limit) and no Ky loss; a drought-stressed field at the same stage
has a lower ratio and a loss proportional to 1.5.

**Negative regression scenario:** a fallow field (no stand) keeps `Kc = 1` and its
water balance is bit-identical to today.

---

## D-2 - [Medium] `cropCoefficient` ignores `cropId`

**Where:** `src/farmbench/engine/weather.ts#cropCoefficient` and
`#CROP_COEFFICIENT_STAGE_BANDS`.

**What happens:** The signature promises a crop-specific coefficient, but the body
returns the stage band only (`cropId` is used just for the undefined guard). Corn and
soybean at the same stage get identical Kc.

**Exact fix:** Either add a per-crop Kc table (e.g. `CROP_COEFFICIENT_BY_CROP`) that
multiplies or overrides the stage band, or rename the parameter to `_cropId` and
document that Kc is stage-only. If the stage-only basis is intended, remove the
`cropId` parameter so callers cannot assume crop specificity.

**Positive regression scenario:** two crops with different published Kc at flowering
produce different potential ET; a crop without an entry falls back to the stage band.

**Negative regression scenario:** for crops with no override, the value equals today's
stage band exactly.

---

## D-3 - [Medium] `irrigated` counterfactual is a fixed 15% haircut selected by a boolean

**Where:** `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` and
`#etWaterQualityFactor`; `irrigated` comes from
`state.water?.irrigationEvents`.

**What happens:** An irrigated field is compared against `etPotentialMm * 0.85`, i.e.
the model assumes irrigation lowers demand by 15% rather than raising actual ET to meet
demand by the depth applied. The flag is a year-wide boolean (`some(...)`), so one
event changes every day of the year, and the applied depth is never read.

**Exact fix:** Derive the irrigated-ET term from the applied depth
(`irrigationEvents` carry mm per event) added to `etActualMm` for the days after
application, or remove the counterfactual from the settlement read and keep it as an
explicitly advisory diagnostic. Do not use a boolean to change the denominator.

**Positive regression scenario:** a field with 25 mm applied in a dry week has a higher
ETa/ETm than the same field without irrigation, and the improvement is proportional to
applied mm, capped at potential.

**Negative regression scenario:** no irrigation events -> rainfed factor equals the
current rainfed factor exactly.

---

## D-4 - [Low] Water-stress alert tells a rainfed agent to "check irrigation"

**Where:** `src/farmbench/engine/observe-alerts.ts` (`crop:water_stress` alert,
`enablingTool: 'get_soil_report'`).

**What happens:** For the dryland persona there is no irrigation rescue, yet the alert's
message suggests it. The enabling tool is a soil report, not a water action, so the hint
is inconsistent.

**Exact fix:** Publish `noRescue: true` for rainfed runs (or always) and phrase the
remedy as observation/harvest timing; keep `get_soil_report` as the enabling tool. If an
irrigation path exists, name it only when the farm owns water rights.

**Positive regression scenario:** a stressed rainfed stand raises an alert whose text names no unavailable action.

**Negative regression scenario:** a farm with active water rights still gets the irrigation hint.

---

## D-5 - [Low] Default run driver is a no-op

**Where:** `README.md` (`farmbench run` defaults to a no-op run) and the run command
wiring.

**What happens:** A naive `farmbench run --seed 1` advances a no-op year: no stand, no
water stress. A student may read an empty season as "no drought".

**Exact fix:** Print the driver name and a `noCropStand` warning in the run summary, or
default a benchmark scenario to a planted driver. Document it beside the drought
readout.

**Positive regression scenario:** the run summary states the driver and whether any stand existed.

**Negative regression scenario:** explicit `--driver scripted_farm_year` behavior is unchanged.

---

## Non-findings (verified)

- `soil.ts#updateSoilWithFlux` is the sole soil-water writer for the agronomy tick; ET is supply-limited and floored at wilting point.
- `waterStressFactor` is advisory with no settlement caller; the live path is `etDeficitYieldFactor` over `WATER_STRESS_KY`.
- Drought suppresses rain and raises ET 1.5x in the same settlement call.
