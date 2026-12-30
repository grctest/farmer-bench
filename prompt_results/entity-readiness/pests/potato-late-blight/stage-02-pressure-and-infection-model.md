# Stage 2 — Pressure and infection model

**Status:** PASS for helpers, PARTIAL for the live potato path (F-02)

## Claim

`pestDegreeDaysForDay`, `leafWetnessHours` and `diseaseInfectionPressure`
implement the published potato equations and produce a seeded, bounded value.
The live potato *yield* channel uses them; the live potato *harvest grade*
channel does not.

## Evidence matrix

| Gate | Anchor | Finding | Class |
|---|---|---|---|
| Degree-day math | `pests.ts:882` `pestDegreeDaysForDay` | Validates finite temps and `upper > base`, clamps both endpoints into `[base, upper]`, returns `max(0, (low+high)/2 − base)`. For 7.2/29 °C this reproduces the prompt band. | source-verified |
| Leaf wetness | `pests.ts:910` `leafWetnessHours` | `rainHours = min(24, precip×2.5)`; `humidity = pct/100`; `dewHours = min(10, max(0,12−tMin) × humidity × 1.5)`; returns `clamp(max(rain, dew), 0, 24)`. Matches the prompt formula exactly. | source-verified |
| Infection pressure | `pests.ts:1002` `diseaseInfectionPressure` | `thermal = clamp(gdd/320)`, `wetness = clamp((wetHours − 0.5×threshold)/threshold)`, `canopy`, `inoculum`; returns `clamp(thermal × wetness × canopy × (0.6 + 0.4×inoculum))`. Requires `profile.kind === 'disease'`, throws otherwise; bounds to `[0,1]`. | source-verified |
| Seeded | `agronomy.ts` `pestPressureComponents` (hash of `seed:fieldId:cropId`) plus `cropWeatherStress` (weather stream) | Both `pestPressureComponents` (daily `advancePestPressure` growth) and `cropWeatherStress` (GDD/wetness infection) are seeded and bounded (`PEST_PRESSURE_CAP_BASIS_POINTS = 10_000`, per-day accrual ≤ 2,500 bp). | source-verified |
| Live use of `diseaseInfectionPressure` | `crop-zones.ts` `cropWeatherStress` (disease profile from `profileForCropState`, `canopySusceptibilityForStage`, `inoculum` from host history) | Returns `infectionPressure` and `leafWetnessHoursValue`; night tick stores both on `stand` (`agronomy.ts` `withStandTelemetry`). | source-verified |
| Live use of `leafWetnessHours` at harvest | `crop-completion-harvest.ts` `applyHarvestCompletion` (wheat/barley wetness share only) | For **potato**, `leafWetnessHours` and the 10 h threshold do **not** reach harvest grading. | source-verified |
| Live use of the profile band at harvest | `crop-quality.ts:87` `potatoBlightPressure` | Separate model: `meanC` envelope `10–30 °C` (not 7.2–29), `moisture = min(1, precip/4)` (not leaf-wetness hours), stage canopy table, `priorPotatoSeasons×0.08`; no degree-day term. `agronomy.ts` writes its output to `cropQuality.blightPressure` each night. | source-verified |

## Trace

- `cropWeatherStress` → `profileForCropState(potato, {disease:1}, {stage})`
  → `potato_late_blight` → `diseaseInfectionPressure(gddAccrued, leafWetness,
  canopy, inoculum)` → `stand.infectionPressure`.
- `agronomy.ts` night pass also builds `potatoBlightPressure(...)` →
  `fieldCropQuality('potato', blightPressure)` → `field.cropQuality.blightPressure`.
- `fieldPestQuality` receives `(1 + 0.5 × infectionPressure)` as its disease
  divisor and is then multiplied by `potatoBlightQuality(blightPressure)`
  (yield quality). Harvest grade consumes `blightPressure` only.

## Findings

- **F-02 (High):** two incompatible pressure models for one disease; the
  published GDD/wetness model and the harvest grade model disagree on value,
  units and drivers.
- Note the prompt's "degree-day band remains advisory-only (V-03)": the
  standalone `pestDegreeDayPressure` is advisory, but `pestDegreeDayShare` *is*
  multiplied into `pestPressureComponents` when `degreeDays` is supplied
  (`agronomy.ts` passes `stand.gddAccrued`), so the degree-day share does feed
  the live `pestQuality` channel. The harvest-grade band remains advisory-free.
