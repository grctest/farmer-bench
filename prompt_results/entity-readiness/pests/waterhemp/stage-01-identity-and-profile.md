# 1. Identity and profile

## Scope

Confirm `PEST_PROFILES` loads `waterhemp` with the published numbers, that crop/profile selection is deterministic, and that `scout_field`/scouting expose the profile with state-derived values.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Profile exists with exact values | `src/farmbench/engine/pests.ts#PEST_PROFILES['waterhemp']` (line 476) | source-verified | weed; corn/corn_early/soybean; 10/35 °C; 250 DD; no leaf-wetness key; 1,800¢/ac; 0.85 efficacy; 0.30 max loss; susceptible emerg/veg/flower |
| First-match determinism | `pests.ts#profileForCropState` | source-verified | iterates `Object.values(PEST_PROFILES)`; highest pressure per guild wins, insertion order ties; provisional excluded unless requested |
| Potato ordering guard | `pests.ts#PEST_PROFILES` order | source-verified | `potato_late_blight` (line ~356) precedes provisional `potato_pvy`/`potato_blackleg` (~393/~417) |
| Scouting exposes profile | `tools/registry/field-work.ts#scout_field` (order 17.5) → `field-work-advisory.ts#pestEpidemiologyAdvice` | source-verified | returns `profileId`, `profileName`, `kind`, `degreeDayThreshold`, `actionThreshold`, `economicThreshold`, `degreeDayShare`; persists `focus: 'weed'` and `treatment.profileId` |
| Profile selection authority shared | `field-work-advisory.ts#pestProfileForCrop` → `pests.ts#profileForCropState` | source-verified | single authority with `includeProvisional: true` for scouting |

## Trace

- **Exposed:** exactly one registry entry; `scout_field` phase `*`, domain `field_work`; handler-arg keys admitted by the generated fallback schema (`fieldId`, `field_id`, `zoneId`, `zone_id`).
- **Reachable:** `field_work` is an open domain in the standard run; no resource prerequisite for scouting.
- **Executed:** handler reads the live `field.cropStand`, calls `pestPressureComponents` and `pestProfileForCrop`; writes a bounded 12-entry `scoutingHistory`.
- **Effective:** the persisted `treatment.profileId` is the same profile settlement queries.
- **Observable:** returned `epidemiology` block names waterhemp and its state-derived GDD share/threshold.

## Status

- Evidence class: `source-verified`
- Outcome: **fully wired** (source)
