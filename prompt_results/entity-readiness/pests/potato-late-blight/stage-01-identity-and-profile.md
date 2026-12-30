# Stage 1 — Identity and profile

**Status:** PASS (source-verified)

## Claim

`potato_late_blight` is the single published potato disease settlement profile:
kind `disease`, host `potato`, base/upper 7.2/29 °C, 320 degree-days, 10 h
leaf-wetness threshold, 4,200 ¢/acre treatment, 0.7 efficacy, 0.5 max yield
loss, susceptible stages `vegetative | flowering | grain_fill`. The two
provisional potato profiles (`potato_pvy`, `potato_blackleg`) are inserted
*after* it and excluded from settlement, so the first-match path is
deterministic.

## Evidence matrix

| Gate | Anchor (current source) | Finding | Class |
|---|---|---|---|
| Profile object | `src/farmbench/engine/pests.ts:427` `PEST_PROFILES.potato_late_blight` | Fields match the prompt exactly (`baseTempC 7.2`, `upperTempC 29`, `degreeDayThreshold 320`, `leafWetnessThresholdHours 10`, `treatmentCostCentsPerAcre 4200`, `treatmentEfficacy 0.7`, `maxYieldLossPct 0.5`, stages `vegetative/flowering/grain_fill`) | source-verified |
| Insertion order | `pests.ts:427`, then `:445` `potato_pvy`, `:460` `potato_blackleg` (both `provisional: true`) | Late blight precedes both provisional entries in `Object.values(PEST_PROFILES)` order | source-verified |
| Single selection authority | `pests.ts` `profileForCropState` | Iterates profiles in insertion order; skips `provisional` unless requested; tie keeps first (`pressure > chosenPressure` is strict). `persistedProfileId` only wins if it names a real profile | source-verified |
| Settlement excludes provisional | `profileForCropState`, `pestProfileIdsForPressure`, `treatmentProfileForGuild` | Provisional PVY/blackleg cannot be selected by settlement or pricing; they remain scoutable via `includeProvisional: true` in `field-work-advisory.ts#pestProfileForCrop` | source-verified |
| Scouting exposes the profile | `src/farmbench/tools/registry/field-work.ts` `scout_field` → `field-work-advisory.ts#pestEpidemiologyAdvice` | For a potato stand in `vegetative`/`flowering`/`grain_fill`, the reported `profileId` is `potato_late_blight` because it precedes PVY/blackleg on equal pressure | source-verified |
| State-derived numbers | `field-work-advisory.ts#pestEpidemiologyAdvice` return block | Publishes `profileId`, `accumulatedDegreeDays` (stand `gddAccrued`), `degreeDayThreshold`, `degreeDayShare`, `leafWetnessHours` (from `leafWetnessHours()` on field weather), `actionThreshold`, `economicThreshold`, `pressureSource` (`persisted_infection` when `stand.infectionPressure` exists) and `advisoryOnly: true` | source-verified |
| No duplicate registration | `PEST_PROFILES`; `CROP_SPRAY_WINDOWS.potato.profileId` | Exactly one `potato_late_blight` profile; the spray-window rule points at it | source-verified |

## Trace

1. `scout_field` (`field-work.ts`, phase `*`, no availability predicate) builds
   generic components and calls `pestProfileForCrop(stand.cropId, components, {stage})`
   → `profileForCropState(..., {includeProvisional:true})` → `potato_late_blight`.
2. `pestEpidemiologyAdvice` reads the stand's own `gddAccrued` and
   `infectionPressure`; the persisted infection pressure wins over the
   degree-day fallback for disease profiles.
3. The response carries profile, GDD share, wetness hours, action and economic
   thresholds, and an advisory forecast.

## Notes

- **Caveat carried to stage 4 (F-02):** harvest grade does not use this
  profile's 7.2/29 °C, 320 GDD or 10 h wetness; it uses
  `crop-quality.ts#potatoBlightPressure` (10–30 °C envelope, `precip/4`, stage
  canopy table). The profile identity is correct; its weather numbers do not
  drive harvest.
- `potatoCureOutcome` and `potatoBlightProtectantWindow` are potato-specific and
  cite no second profile.
