# Stage 1-2: identity/profile and pressure/infection model

## Stage 1 - Identity and profile

**Verdict: pass.**

| Gate | Verdict | Evidence |
|---|---|---|
| Profile loads | pass | `dry_bean_sclerotinia` at `src/farmbench/engine/pests.ts:489-503`: `kind: 'disease'`, `cropIds: ['dry_bean','sunflower']`, 10/28 °C, 380 DD, 12 h wetness, 3,200¢, efficacy 0.6, max loss 0.25, `susceptibleStages: ['flowering','grain_fill']`. **source-verified** |
| Host crop present | pass | `cropIds` includes both hosts (`pests.ts:493`). **source-verified** |
| Stage gates pressure | pass | `profileForCropState` skips a profile when `susceptibleStages` does not include the stage (`pests.ts:547-553`); `crop-zones#cropWeatherStress` calls it with `{ disease: 1 }` and the stand stage (`crop-zones.ts:1629-1638`). **source-verified** |
| Scouting exposes profile | pass | `scout_field` uses `pestProfileForCrop` (`field-work-advisory.ts:97-113`) and persists a treatment block with `profileId` (`field-work.ts:898-921`). **source-verified** |

## Stage 2 - Pressure and infection model

**Verdict: pass (bounded), with a persistence caveat.**

| Gate | Verdict | Evidence |
|---|---|---|
| Degree-days | pass | `pestDegreeDaysForDay` (`pests.ts:749-771`). **source-verified** |
| Leaf wetness | pass | `leafWetnessHours` (`pests.ts:777-802`) matches the prompt's rain/dew formulas. **source-verified** |
| `diseaseInfectionPressure` | pass | `thermal * wetness * canopy * (0.6 + 0.4*inoculum)` clamped 0..1, wetness threshold 12 from the profile (`pests.ts:869-902`, `:891`). Called with the dry-bean profile in `crop-zones.ts:1645-1658`. **source-verified** |
| Persisted bounded | partial | `withStandTelemetry` writes only defined fields (`crop-zones.ts:1533-1545`), and the agronomy tick supplies `infectionPressure`/`leafWetnessHours` only when `infectionPressure > 0` (`agronomy.ts:1973-1975`). The stand value therefore never decays and keeps the last wet reading. **source-verified** |

Trace: profile -> `cropWeatherStress` (dry-bean profile) ->
`diseaseInfectionPressure` -> `withStandTelemetry` -> `stand.infectionPressure`
-> harvest `sclerotiniaDiseasePressure` (`crop-completion-harvest.ts:1049-1052`).
