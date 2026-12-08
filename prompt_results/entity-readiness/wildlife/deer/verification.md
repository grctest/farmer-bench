# Deer - verification

## Fixed evidence setup

- Seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- **Runtime behaviour not re-probed.** No dispatcher probe was authorized, no tests or full check chain were run,
  and the lat CLI is not installed. Claims are source-derived unless labelled `committed-artifact`/`historical`.

## What was verified (source-verified)

- Profile constants and crops: `wildlife.ts:34-44`.
- Pressure formula (triangular band, no baseline) and RNG stream: `wildlife.ts:204-231`.
- Threshold authority: `wildlife.ts:322-339`, `pests.ts:1022-1059`.
- Damage path and its agronomy caller: `wildlife.ts:506-532`, `agronomy.ts:984-1026`, `agronomy.ts:1661`.
- Damage reaches quality -> yield/grade: `phenology.ts:740-778`, `crop-zones.ts:1078`, `crop-completion.ts:575-579`.
- Controls, caps, habituation, suppression: `wildlife.ts:96-148`, `274-293`, `412-431`, `642-746`.
- Observation, status, alerts, observation tail: `registry/wildlife.ts:27-266`, `wildlife.ts:752-858`, `observe-views.ts:3397`.
- Night complaints: `community.ts:1085-1111`, `1268-1315`, `1428-1465`, `finance/lifecycle-night.ts:24`.
- Invariants: `state/invariants-extra.ts:521-550`.
- Reachability: `availableToolsForState` (`tools/registry.ts:747`) has no predicate for the three wildlife tools; phase gate only.
- Prompt premise drift: `prompts/plan-prompt/wildlife-01-deer.md` vs `wildlife.ts:154,223-228`.

## What could not be verified

- Runtime dispatcher success / a full 365-day run / second-season behaviour (not re-probed).
- Per-tool schema admission of `controlId` and `field_id`: `input-schema-fallbacks.json` is a single minified
  record too large for the grep/read tools here; only the global-vocabulary parity test
  (`tests/unit/tools/schema-handler-parity.test.ts`) and the committed dispatcher test (`tests/unit/engine/wildlife.test.ts:347`)
  support it as committed-artifact evidence.
- Economic calibration of the 120-exposure-day convention (see WLD-deer-M1).

## Queries used (grep-tool patterns; `rg` binary is absent in this environment)

- `wildlifeFieldFactor|wildlifeObservation|recordWildlifeObservation|installWildlifeControl|wildlifeAlerts|wildlifePressure` in `src/farmbench/engine`
- `wildlife` in `src/farmbench/tools`
- `[Ww]ildlife|[Vv]ertebrate|[Dd]eer` in `lat.md`
- `crop_damage|wildlifeCropDamageComplaint|COMMUNITY_COMPLAINT_KINDS` in `src/farmbench`
- `applyWildlifeNightComplaints|applyCommunityNight|MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT`
- `cumulativeQuality` in `src/farmbench/engine`
- `fallbackArgKeysFor|schema parity|inputSchema.*properties` in `tests`

## Evidence-class summary

| Class | Count (material claims) |
|---|---|
| source-verified | ~20 |
| committed-artifact | 2 (dispatcher test, parity test) |
| runtime-probed | 0 |
| historical | prompt premise (0.4 cap, 0.25 baseline) |

## Enhancement pass

- **Re-verified:** every finding's cited symbol and number against the current tree (no dispatcher probe; runtime still not re-probed).
- **Direct reads:** `src/farmbench/engine/wildlife.ts` (whole file), `src/farmbench/tools/registry/wildlife.ts` (whole file), `src/farmbench/engine/pests.ts:1000-1059`, `src/farmbench/engine/agronomy.ts:960-1071,1600-1689`, `src/farmbench/engine/phenology.ts:690-778,930-976`, `src/farmbench/engine/community.ts:1060-1111,1250-1315,1415-1474`, `src/farmbench/engine/state/invariants-extra.ts:510-551`, `src/farmbench/engine/state/field-state.ts:200-239`, `src/farmbench/tools/registry.ts:260-399,440-619,735-789,905-943`, `src/farmbench/tools/input-schema-fallbacks.ts:80-121`.
- **Grep queries:** `wildlifeFieldFactor|fieldPestQuality`; `cumulativeQuality`; `record_wildlife_observation`; `REQUIRED_TOOL_ARGS|requiredToolArgs|required.*alternative`; `scout_field|scoutingOwnerHours|ownerHoursError`; `wildlife` in `lat.md/`.
- **Re-derived arithmetic:** `wildlifeExposureDaysForSpecies('deer') = min(120, 365) = 120`; band/window overlap = 299 positive days (61-359); `economicThresholdForSpecies('deer', deer_fence) = 5,200 / (100,000 x 0.18 x 0.78) = 0.370`; one-day peak preventable share = 3,510 c/acre.
- **Evidence-class summary:** all re-checked claims remain source-verified; committed-artifact claims unchanged; runtime-probed 0; historical prompt premises unchanged. Source arithmetic cannot prove dispatcher success or a working 365-day season.
- **Could not verify:** dispatcher success, a full 365-day fixed-seed run, second-season persistence or fence profitability - no probe was authorized; runtime not re-probed.
- **Stale references corrected:** `availableToolsForState` is at `src/farmbench/tools/registry.ts:919`, not `:747` as written above; the finding it supports (no wildlife-specific availability predicate) still holds.
