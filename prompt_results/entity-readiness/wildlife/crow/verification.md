# Crow - verification

## Fixed evidence setup

- Seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- **Runtime behaviour not re-probed** (no dispatcher probe authorized; no tests or full check chain run; lat CLI unavailable).

## What was verified (source-verified)

- Profile, crops, window: `wildlife.ts:55-64`.
- Pressure formula (triangular, no baseline): `wildlife.ts:204-231`.
- Threshold authority: `wildlife.ts:322-339`, `pests.ts:1022-1059`.
- Damage path and agronomy caller: `wildlife.ts:506-532`, `agronomy.ts:984-1026,1661`.
- Quality -> yield/grade: `phenology.ts:740-778`, `crop-zones.ts:1078`, `crop-completion.ts:575-579`.
- Sunflower harvest bird path: `wildlife.ts:438-462`, `crop-completion-harvest.ts:1106-1122`.
- Controls, caps, habituation, suppression: `wildlife.ts:106-148,274-293,412-431,642-746`.
- Observation/status/alerts: `registry/wildlife.ts:27-266`, `wildlife.ts:752-858`, `observe-views.ts:3397`.
- Night complaints: `community.ts:1085-1111,1268-1315,1428-1465`, `finance/lifecycle-night.ts:24`.
- Invariants: `invariants-extra.ts:521-550`.
- Band/window mismatch: `wildlife.ts:55-64,223-228,488-500`.
- Prompt drift: `prompts/plan-prompt/wildlife-03-crow.md` vs source.

## What could not be verified

- Runtime dispatcher success, a full 365-day season, second-season persistence (not re-probed).
- Per-tool schema admission of `controlId`/`field_id`: the minified `input-schema-fallbacks.json` is too large for the available grep/read tools; supported only as committed-artifact via `tests/unit/engine/wildlife.test.ts:347` and `tests/unit/tools/schema-handler-parity.test.ts`.
- Economic calibration of the 120-exposure-day convention and the interaction between the quality path and the sunflower harvest bird path.

## Queries used (grep-tool patterns; `rg` binary absent)

- `wildlifeFieldFactor|wildlifeObservation|recordWildlifeObservation|installWildlifeControl|wildlifeAlerts|wildlifePressure` in `src/farmbench/engine`
- `wildlife` in `src/farmbench/tools`
- `[Ww]ildlife|[Vv]ertebrate|[Dd]eer` in `lat.md`
- `crop_damage|wildlifeCropDamageComplaint|COMMUNITY_COMPLAINT_KINDS` in `src/farmbench`
- `birdDamagePctForExposure|BIRD_DAMAGE` in `src/farmbench/engine`
- `cumulativeQuality` in `src/farmbench/engine`

## Evidence-class summary

| Class | Count (material claims) |
|---|---|
| source-verified | ~22 |
| committed-artifact | 2 |
| runtime-probed | 0 |
| historical | prompt premise (0.4 cap, 0.25 baseline, active days 40-140) |

## Enhancement pass

- **Re-verified:** every finding's cited symbol and number against the current tree (no dispatcher probe; runtime still not re-probed).
- **Direct reads:** `src/farmbench/engine/wildlife.ts` (whole file), `src/farmbench/tools/registry/wildlife.ts` (whole file), `src/farmbench/engine/pests.ts:1000-1059`, `src/farmbench/engine/agronomy.ts:960-1071,1600-1689`, `src/farmbench/engine/phenology.ts:690-778,930-976`, `src/farmbench/engine/community.ts:1060-1111,1250-1315,1415-1474`, `src/farmbench/engine/state/invariants-extra.ts:510-551`, `src/farmbench/engine/crop-completion-harvest.ts:1085-1134`, `src/farmbench/engine/state/field-state.ts:200-239`, `src/farmbench/tools/registry.ts:260-399,440-619,735-789,905-943`, `src/farmbench/tools/input-schema-fallbacks.ts:80-121`, `src/farmbench/tools/registry/schema-extras.ts`.
- **Grep queries:** `wildlifeFieldFactor|fieldPestQuality`; `cumulativeQuality`; `record_wildlife_observation`; `REQUIRED_TOOL_ARGS|requiredToolArgs|required.*alternative`; `scout_field|scoutingOwnerHours|ownerHoursError`; `wildlife` in `lat.md/`.
- **Re-derived arithmetic:** `wildlifeExposureDaysForSpecies('crow') = min(120, 260-40) = 120`; band/window overlap = 160 positive days (101-260); `economicThresholdForSpecies('crow', bird_netting) = 3,400 / (100,000 x 0.18 x 0.7) = 0.270`; one-day peak preventable share = 1,750 c/acre.
- **Evidence-class summary:** all re-checked claims remain source-verified; committed-artifact claims unchanged; runtime-probed 0; historical prompt premises unchanged. Source arithmetic cannot prove dispatcher success or a working 365-day season.
- **Could not verify:** dispatcher success, a full 365-day fixed-seed run, second-season persistence or control profitability - no probe was authorized; runtime not re-probed.
- **Stale references:** no finding line range had moved; all cited crow symbols still exist.
