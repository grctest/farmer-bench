# Stage 1 — Identity and profile

**Status: Fully functional (source-verified).** One profile, correct published values, correct host
and stage gates, exposed through scouting.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Exactly one `soybean_aphid` profile | `src/farmbench/engine/pests.ts:354` (`PEST_PROFILES`) — global search finds no other definition | source-verified |
| Kind insect, cropIds `['soybean']` | `pests.ts:356-357` | source-verified |
| 8/30 °C band, 420 DD | `baseTempC: 8`, `upperTempC: 30`, `degreeDayThreshold: 420` (`pests.ts:358-361`) | source-verified |
| No leaf-wetness requirement | `leafWetnessThresholdHours` absent from the profile | source-verified |
| 2,200 ¢/acre, 0.8 efficacy, 0.2 max loss | `pests.ts:362-366` (`actionThreshold 0.18`) | source-verified |
| Susceptible stages gate pressure | `susceptibleStages: ['vegetative','flowering']`; `profileForCropState` honours it (`pests.ts:517`) | source-verified |
| Scouting exposes the profile with state-derived numbers | `field-work.ts:753-826` (`scout_field`) → `pestProfileForCrop` → `pestEpidemiologyAdvice` (`field-work-advisory.ts:107`) | source-verified |
| Single profile-selection authority | `profileForCropState` used by scouting, weather stress, harvest and observation | source-verified |

## Trace

- **Exposed:** `PEST_PROFILES.soybean_aphid` (`pests.ts:354`). No placeholder / duplicate registration.
- **Reachable:** `scout_field` registered once at `field-work.ts:708`, `domain: field_work`,
  `phase: '*'`; `availableToolsForState` admits it on any state with the field_work domain.
- **Executed:** `scout_field` handler calls `pestPressureComponents` then `pestProfileForCrop`
  (`field-work.ts:753-775`), which delegates to `profileForCropState` (`field-work-advisory.ts:95`).
- **Effective:** returns `profileId`, `profileName`, `kind`, `actionThreshold`, `economicThreshold`,
  `degreeDayThreshold`, `degreeDayShare`, `todayDegreeDays`, plus `epidemiology.treatment`.
- **Observable:** `fieldDecisionProjection.pestPressure` publishes the selected profile
  (`observe-alerts.ts:4622-4664`).
- **Settled:** the profile id is persisted as `field.cropQuality.settledPestProfileId` at Night
  (`agronomy.ts:2105-2112`).
- **Invariants:** `settledPestProfileId` is a free string; no bound check (low risk).

## Caveats

- The description of `scout_field` states "treat when expected yield loss exceeds ~15%", while
  the live decision threshold is `economicThresholdPressure` (about 17.1 % for soybean at catalog
  value); the description is approximate, not an error in the engine. (See Stage 5.)
- `susceptibleStages` is enforced but not disclosed to the agent (F-04).
