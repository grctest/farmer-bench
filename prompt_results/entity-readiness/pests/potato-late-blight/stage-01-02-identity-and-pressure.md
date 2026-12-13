# Stages 1-2 - Identity and pressure model (potato late blight)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. All rows source-verified.

## Stage 1 - Identity and profile

| Gate | Evidence | Result |
|---|---|---|
| Exactly one registry entry | `src/farmbench/engine/pests.ts:422` inside `PEST_PROFILES` (`pests.ts:348`) | Pass |
| Kind and host | `kind: 'disease'`, `cropIds: ['potato']` (`pests.ts:425-426`) | Pass |
| Thermal band / threshold | `baseTempC: 7.2`, `upperTempC: 29`, `degreeDayThreshold: 320` (`pests.ts:427-429`) | Pass |
| Wetness / economics / loss | `leafWetnessThresholdHours: 10`, `actionThreshold: 0.15`, `treatmentCostCentsPerAcre: 4200`, `treatmentEfficacy: 0.7`, `maxYieldLossPct: 0.5` (`pests.ts:430-434`) | Pass |
| Stage gate | `susceptibleStages: ['vegetative','flowering','grain_fill']` (`pests.ts:435`); `grain_fill` is the documented tuber-bulking alias (`observability.ts:1988`) | Pass (doc drift only, PB-2) |
| First-match determinism | `profileForCropState` iterates `Object.values(PEST_PROFILES)` in insertion order and replaces only on a strictly greater pressure (`pests.ts:535-559`). `potato_late_blight` is declared at `:422` before `potato_pvy` (`:442`) and `potato_blackleg` (`:457`); all three are disease profiles scored on the same `components.disease`, so the tie keeps late blight. | Pass |
| Provisional shadowing at emergence | PVY lists `emergence` (`pests.ts:454`); late blight does not, so at emergence a scouting card with `includeProvisional` can name PVY, which never settles | PB-5 |
| Scouting exposure | `scout_field` (`field-work.ts:698`) -> `pestProfileForCrop` (`field-work-advisory.ts:97`) -> profile; numbers from `pestEpidemiologyAdvice` (`field-work-advisory.ts:116`) | Pass |

## Stage 2 - Pressure and infection model

The generic math is identical to the shared pest engine:

```
pestDegreeDaysForDay(base, upper, tMin, tMax)  pests.ts:749
leafWetnessHours(precip, tMin, tMax, humidity)  pests.ts:777
diseaseInfectionPressure = thermal * wetness * canopy * (0.6 + 0.4*inoculum)  pests.ts:869
  thermal = clamp(dd / 320, 0, 1); wetness = clamp((wetHours - 5) / 10, 0, 1)
```

| Check | Evidence | Result |
|---|---|---|
| Bounded | `pests.ts:898-901` clamps to 0..1; temperature inputs clamped to the band at `:768-770` | Pass |
| Seeded | No RNG; seeded weather plus persisted stand state; field hash at `agronomy.ts:887-892` | Pass (deterministic) |
| Live profile-based infection | `cropWeatherStress` (`crop-zones.ts:1861`) selects the profile at `:1931` and calls `diseaseInfectionPressure` at `:1947` with canopy by stage (`:1850-1858`) | Pass |
| Live potato-specific pressure | `potatoBlightPressure` (`crop-quality.ts:63-102`) uses a mean-temperature envelope (10-30 °C), `precipMm/4`, stage canopy and rotation. It does **not** use degree days, leaf wetness, `diseaseInfectionPressure` or the profile. | PB-1 |
| Dew-driven infection | `leafWetnessHours` credits dew (`pests.ts:799-800`), but `potatoBlightPressure` sees only rain (`crop-quality.ts:83`), so a humid rainless canopy gives zero moisture in the cure model | NEW-B |
| Night persistence | `cropQuality: fieldCropQuality('potato', blightPressure)` written only at Night (`agronomy.ts:1539-1542`) | Pass, but replaces the record (NEW-01) |

Arithmetic illustration (source-derived): 8 mm rain with mean 20 °C gives `potatoBlightPressure = 0.75 * 1 * 1 * canopy` (0.75 at flowering, 0.68 at grain fill); with 0 mm rain the moisture term is 0 and only rotation (< 0.25) survives, regardless of dew hours.

## Verdict for stages 1-2

Identity and the generic profile pressure are correct and deterministic; the potato settlement pressure is a second, profile-independent model (PB-1) that ignores dew (NEW-B).
