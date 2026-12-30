# Stage 1 — Identity and profile

## Scope

`corn_rootworm` insect, host crops `corn` / `corn_early`, 10/30 °C band, 550 degree-days, no leaf-wetness requirement, 2,600¢/acre control, 0.75 efficacy, 0.25 max loss. Verify `PEST_PROFILES` loads it, `cropIds`/`susceptibleStages` gate it, and scouting exposes the profile with state-derived numbers.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| Exposed | single `corn_rootworm` registry row in `PEST_PROFILES` | `src/farmbench/engine/pests.ts:340-352` — `source-verified` |
| Values | `kind:'insect'`, `cropIds:['corn','corn_early']`, `baseTempC:10`, `upperTempC:30`, `degreeDayThreshold:550`, `actionThreshold:0.2`, `treatmentCostCentsPerAcre:2600`, `treatmentEfficacy:0.75`, `maxYieldLossPct:0.25`, `susceptibleStages:['emergence','vegetative']`; no `leafWetnessThresholdHours` | same | `source-verified` |
| Reachable | `profileForCropState('corn', components, {stage})` returns rootworm when insect pressure is highest and stage is susceptible; skips it at flowering/grain_fill (`susceptibleStages`); excludes provisional profiles | `pests.ts:517-568`; `field-work-advisory.ts:97-114` (`pestProfileForCrop` wraps it with `includeProvisional:true`, so stage still gates) | `source-verified` |
| Observable | `scout_field` resolves `profile = pestProfileForCrop(stand.cropId, scopedComponents, {stage})` and returns `epidemiology` from `pestEpidemiologyAdvice` with `profileId`, `profileName`, `kind`, `degreeDayThreshold`, `degreeDayShare`, `actionThreshold`, `economicThreshold`, `treatment` | `field-work.ts:708-1065`; `field-work-advisory.ts:116-289` | `source-verified` |
| Host crop | `corn_early` shares the same corn stress weights (`CROP_STRESS_WEIGHTS['corn_early']`) and is in `cropIds` | `phenology.ts:928` | `source-verified` |

## Trace

1. `PEST_PROFILES` row is read by `profileForCropState` (`pests.ts:517`) at three live call sites: agronomy profile selection (`agronomy.ts` ~1707), `crop-zones.ts#cropWeatherStress` (disease branch) and harvest settlement (`crop-completion-harvest.ts:1432`).
2. `susceptibleStages` gate is enforced in `profileForCropState` and again in `pestPressureComponents` (`agronomy.ts:1008-1015`) which zeroes the guild outside the window.
3. `scout_field` (`field-work.ts:708`, domain `field_work`, action `scout`, phase `*`) exposes the profile with `gddAccrued`-derived `degreeDayShare`, catalog `economicThreshold`, and `treatment.treat`. `scout_field_visit` (`info-economy.ts:709`, domain `observe`, phase `*`) records a noisy observation and a `treatment` block keyed by `profileForCropState`.
4. State mutation: `scout_field` appends to `field.scoutingHistory` and (zone-scoped) stamps `zone.pestLevel`/`diseaseLevel` (`field-work.ts:954-996`).

## Verdict

**Fully functional (source-verified)** for identity/profile. The profile carries every published value and the gating is state-derived. Observation gap for the stage window is recorded in F-06 (stage 9).

## Findings

- F-06 (Low): `susceptibleStages` is not exposed in the scout/epidemiology payload (see stage 9).
