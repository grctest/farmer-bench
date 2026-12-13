# Stages 1-2 - Identity and pressure model (dry bean sclerotinia)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. All rows source-verified.

## Stage 1 - Identity and profile

| Gate | Evidence | Result |
|---|---|---|
| Exactly one registry entry | `PEST_PROFILES.dry_bean_sclerotinia` (`src/farmbench/engine/pests.ts:489`) | Pass |
| Kind and hosts | `kind: 'disease'`, `cropIds: ['dry_bean','sunflower']` (`pests.ts:492-493`) | Pass |
| Band / threshold | `baseTempC: 10`, `upperTempC: 28`, `degreeDayThreshold: 380` (`pests.ts:494-496`) | Pass |
| Wetness / economics / loss | `leafWetnessThresholdHours: 12`, `actionThreshold: 0.2`, `treatmentCostCentsPerAcre: 3200`, `treatmentEfficacy: 0.6`, `maxYieldLossPct: 0.25` (`pests.ts:497-501`) | Pass |
| Stage gate | `susceptibleStages: ['flowering','grain_fill']` (`pests.ts:502`) | Pass |
| First match for dry bean | Only disease profile for dry bean in `PEST_PROFILES`; `profileForCropState` (`pests.ts:514-561`) resolves it deterministically | Pass |
| First match for sunflower | Same profile (only sunflower disease profile); white mould is soybean-only (`pests.ts:392-406`) | Pass |
| Scouting exposure | `scout_field` (`field-work.ts:698`) -> `pestProfileForCrop` (`field-work-advisory.ts:97`) -> profile; numbers from `pestEpidemiologyAdvice` (`:116`) | Pass |

## Stage 2 - Pressure and infection model

| Check | Evidence | Result |
|---|---|---|
| Degree days | `pestDegreeDaysForDay` (`pests.ts:749-771`) | Pass |
| Wetness | `leafWetnessHours` (`pests.ts:777-802`) | Pass |
| Infection pressure | `diseaseInfectionPressure` (`pests.ts:869-902`), thermal share of 380 DD, wet threshold 12, stage canopy (`crop-zones.ts:1850-1858`) | Pass |
| Bounded | Clamped 0..1 (`pests.ts:898-901`) | Pass |
| Seeded/deterministic | No RNG; seeded weather plus persisted state | Pass (deterministic) |
| Live in `crop-zones` | Profile selected at `crop-zones.ts:1931`, pressure computed at `:1944-1959` | Pass |
| Harvest pressure helper | `sclerotiniaDiseasePressure` (`pests.ts:569-590`) combines infection pressure with a wetness share using the profile's own 12 h threshold | Pass |

Arithmetic illustration (source-derived): at flowering, `gddAccrued >= 380` saturates the thermal term; a 6 mm rain day gives wetness 1; canopy is 1; inoculum 1 gives infection pressure 1. At harvest the same wetness is applied again by `sclerotiniaDiseasePressure`, so wetness enters twice (multiplicatively) rather than once.

## Verdict for stages 1-2

Identity and bounded pressure are correct. Note the double wetness weighting in the harvest helper (documented, not a defect by itself).
