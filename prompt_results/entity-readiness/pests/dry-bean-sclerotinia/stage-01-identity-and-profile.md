# Stage 1 — Identity and profile

**Stage verdict: Fully functional (with a reachability caveat carried to stage 11).**
Evidence: source-verified; no runtime probe.

## Profile identity

`PEST_PROFILES.dry_bean_sclerotinia` at `src/farmbench/engine/pests.ts:492-506` is one registry entry:

| Field | Value | Matches prompt |
|---|---|---|
| `id` / `name` | `dry_bean_sclerotinia` / "Sclerotinia (dry bean / sunflower)" | yes |
| `kind` | `disease` | yes |
| `cropIds` | `['dry_bean', 'sunflower']` | yes |
| `baseTempC` / `upperTempC` | 10 / 28 | yes |
| `degreeDayThreshold` | 380 | yes |
| `leafWetnessThresholdHours` | 12 | yes |
| `actionThreshold` | 0.2 | yes |
| `treatmentCostCentsPerAcre` | 3200 | yes |
| `treatmentEfficacy` | 0.6 | yes |
| `maxYieldLossPct` | 0.25 | yes |
| `susceptibleStages` | `['flowering', 'grain_fill']` | yes |
| `provisional` | absent (non-provisional) | settlement-eligible |

`profileForCropState` (`src/farmbench/engine/pests.ts:517-566`) is the single selection authority: it filters by `cropIds`, excludes provisional profiles unless `includeProvisional: true`, honours `susceptibleStages` when a stage is supplied, and returns a `persistedProfileId` match first. `sclerotiniaHostCropIds` / `sclerotiniaAffectsCrop` (`pests.ts:665-675`) re-export the two-host set from the same profile.

## Exposed and reachable

- Regression entry: `TOOL_REGISTRY` contains one `dry_bean_sclerotinia`-relevant advisory tool family; no duplicate registration and no placeholder. `providerVisibleTools` filters `agentSafe === false` / placeholder entries only; this profile is not a tool, it is reached through `scout_field` (domain `field_work`, phase `*`, order 17.5), `scout_field_visit` (domain `observe`, phase `*`, order 81) and `get_field_status` (domain `observe`, phase `*`, order 1.5).
- `scout_field` (`src/farmbench/tools/registry/field-work.ts:708`) resolves the profile with `pestProfileForCrop` -> `profileForCropState` (`field-work-advisory.ts:97-113`), which passes `includeProvisional: true` and the stand stage. `pestEpidemiologyAdvice` (`field-work-advisory.ts:116+`) returns `profileId`, `cropId`, `stage`, `pressure`, `pressureSource`, `actionThreshold`, `treatment.economicThreshold`, `treatment.currentPressure`, `forecast` and `advisoryOnly`. Numbers are derived from the stand, weather and catalog row (crop value is `pestCropValueCentsPerAcre`).
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:500+`) publishes `crop.id`, `crop.stage`, `infectionPressure`, `leafWetnessHours`, `predictedFloweringDay`, `rotationPathogenPressure` and a derived `sclerotiniaPressurePct` only for `sclerotiniaAffectsCrop` hosts (`observe-views.ts:5037-5050`).
- Stage gates are applied where the pressure is created: `cropWeatherStress` selects the profile with `{ stage: stand.stage }`, and `agronomy` / `observe-alerts` do the same. `sclerotiniaHarvestSettlement` does not re-gate on stage: it consumes the persisted infection pressure, which is only accrued in a susceptible stage.

## Trace

| Step | Symbol | Evidence |
|---|---|---|
| Registry | `PEST_PROFILES` (`pests.ts:492`) | source-verified |
| Selection authority | `profileForCropState` (`pests.ts:517`) | source-verified |
| Provider surface | `scout_field` (`field-work.ts:708`), `get_field_status` (`observability.ts:500`), `scout_field_visit` (`info-economy.ts:709`) | source-verified |
| Availability | phase `*` / `field_work` or `observe`; no extra runtime state gate | source-verified |
| Observation | `pestEpidemiologyAdvice` (`field-work-advisory.ts:116`), `observe-views.ts:5037` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Exact seven profile numbers and two hosts | `pests.ts:492-506` | source-verified | pass |
| Susceptible stages gate pressure | `profileForCropState` (`pests.ts:543-551`), `crop-zones.ts:2065` | source-verified | pass |
| Profile is visible with state-derived numbers | `field-work.ts:836-849`, `field-work-advisory.ts:144-186` | source-verified | pass |
| `scout_field` is reachable without a hidden state gate | `availableToolsForState` / phase `*` | source-verified | pass |
| Sunflower shares the profile | `sclerotiniaHostCropIds` (`pests.ts:665-675`) | source-verified | pass |

**Next enabling tool offered to the agent:** `spray_field` (the threshold alert) or `scout_field` (the forecast alert), both phase `M/A/E` for the spray.
