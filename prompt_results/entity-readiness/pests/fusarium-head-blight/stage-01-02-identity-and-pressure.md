# Stages 1-2 - Identity and pressure model

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**; every row is **source-verified** unless marked otherwise.

## Stage 1 - Identity and profile

| Gate | Evidence | Result |
|---|---|---|
| Exactly one registry entry | `src/farmbench/engine/pests.ts:407` inside `PEST_PROFILES` (`pests.ts:348`); no second `fusarium_head_blight` key | Pass |
| Kind and hosts | `kind: 'disease'`, `cropIds: ['winter_wheat','barley']` (`pests.ts:410-411`) | Pass |
| Thermal band / threshold | `baseTempC: 5`, `upperTempC: 30`, `degreeDayThreshold: 400` (`pests.ts:412-414`) | Pass |
| Wetness / economics / loss | `leafWetnessThresholdHours: 15`, `actionThreshold: 0.16`, `treatmentCostCentsPerAcre: 2400`, `treatmentEfficacy: 0.6`, `maxYieldLossPct: 0.3` (`pests.ts:415-419`) | Pass |
| Stage gate | `susceptibleStages: ['flowering']` (`pests.ts:420`) | Pass |
| Profile selection authority | `profileForCropState` (`pests.ts:514`) honours `persistedProfileId`, excludes provisional profiles, enforces `susceptibleStages`, deterministic insertion-order tie-break | Pass |
| Scouting exposure | `scout_field` (`src/farmbench/tools/registry/field-work.ts:698`) -> `pestProfileForCrop` (`field-work-advisory.ts:97`) -> `profileForCropState`; numbers from `pestEpidemiologyAdvice` (`field-work-advisory.ts:116`) | Pass |
| Spray-window rule | `CROP_SPRAY_WINDOWS.barley` names this profile (`pests.ts:1262-1270`); **no `winter_wheat` rule** (`pests.ts:1238`, `1250-1282`) | FB-2 |

Reachability note: scouting at a stage outside `flowering` still returns a scouting record, but `profileForCropState` excludes the profile, so `epidemiology` is absent and no treatment block is written (`field-work.ts:762-839`, `1012`). That is specific and non-destructive.

## Stage 2 - Pressure and infection model

```
pestDegreeDaysForDay(base=5, upper=30, tMin, tMax)   pests.ts:749  -> max(0, mean(clamped) - base)
leafWetnessHours(precip, tMin, tMax, humidity)        pests.ts:777  -> max(min(24, precip*2.5), min(10, max(0,12-tMin)*hum*1.5))
pestDegreeDayShare(profile, dd)                       pests.ts:805  -> clamp(dd / 400, 0, 1)
diseaseInfectionPressure                              pests.ts:869
  thermal  = pestDegreeDayShare
  wetness  = clamp((wetHours - 15*0.5) / 15, 0, 1)
  canopy   = clamp(canopySusceptibility, 0, 1)
  inoculum = clamp(inoculum, 0, 1)
  result   = clamp(thermal * wetness * canopy * (0.6 + 0.4*inoculum), 0, 1)
```

| Check | Evidence | Result |
|---|---|---|
| Degree-day math bounded | `pests.ts:768-770` clamps both temperatures to the band | Pass |
| Wetness math matches spec | rain `min(24, precip*2.5)`, dew `min(10, max(0,12-tMin)/100*humidity*1.5)` (`pests.ts:797-801`) | Pass |
| Pressure bounded 0..1 | `pests.ts:898-901` | Pass |
| Seeded/deterministic | No RNG; inputs are seeded weather plus persisted stand state. `pestPressureComponents` also hashes `seed:fieldId:cropId` (`agronomy.ts:887-892`) | Pass (deterministic, not a stream draw) |
| Live infection input | `cropWeatherStress` (`crop-zones.ts:1861`) passes `degreeDays: stand.gddAccrued`, stage canopy `CANOPY_SUSCEPTIBILITY_BY_STAGE` (`crop-zones.ts:1850`), inoculum from same-crop history (`crop-zones.ts:1953-1958`) | Pass |
| Drought suppression | Rain term is zeroed under drought (`crop-zones.ts:1920`, `agronomy.ts:1518`) | Pass |
| Stage gating in the live path | `profileForCropState(..., {stage})` at `crop-zones.ts:1931` and `agronomy.ts:1638-1650`; pressure zeroed outside `susceptibleStages` at `agronomy.ts:948-958` | Pass |
| Pressure is cumulative | Not cumulative: each tick recomputes from a fixed base (`{weeds:0.1, insects:0.08, disease:0.05}`, `agronomy.ts:915`) plus day/daysPlanted growth | Design note, bounded |

Arithmetic illustration (source-derived, not runtime): a wet flowering day with 10 mm rain gives wetness 1; at `gddAccrued >= 400` thermal saturates at 1; a closed flowering canopy is 1; inoculum 0 gives pressure 0.6, inoculum 1 gives 1.0. A dry day (0 mm, tMin 10, RH 60%) gives dew hours `min(10, 2*0.6*1.5)=1.8` -> wetness 0 -> zero pressure.

## Verdict for stages 1-2

Identity is complete and the pressure math is seeded, bounded and live on both host crops. The only identity-surface gaps are the missing winter-wheat spray window (FB-2) and the absence of any beneficial guild targeting this pest (NEW-04).
