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
