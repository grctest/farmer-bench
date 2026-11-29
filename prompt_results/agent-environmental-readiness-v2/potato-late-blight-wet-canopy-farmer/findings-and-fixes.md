# Findings and fixes — potato late-blight wet-canopy farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe on current source; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every suspected gap was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| P-01 | Medium-High | Spray/variety does not change persisted blight pressure; only the harvest timing factor | OPEN (narrowed) | 1,3,4 |
| P-02 | Medium | No published fixed-seed counterfactual for this lens | OPEN | 5 |
| P-03 | Medium | Wetness/rotation pressure is single-day and saturates early | OPEN | 1,2 |
| P-04 | Low | Cure grade and timing grade can disagree on one lot | OPEN | 4 |

## P-01 — Medium-High — Intervention does not move pressure (OPEN, narrowed)

- **Evidence [source-verified]:** `potatoBlightPressure` inputs are `tMinC/tMaxC/precipMm/stage/priorPotatoSeasons` only (`crop-quality.ts:50-56`); `potatoBlightQuality` reads pressure alone (`:93-96`). Spray effects are read only at harvest (`crop-completion-harvest.ts:886-921`).
- **Narrowed:** the old suspicion "pressure helper has no quality/settlement caller" is **resolved** — `agronomy.ts:1019-1048,1166-1168` and `crop-completion-harvest.ts:911-921` call it. What remains is that intervention never feeds back into the pressure number.
- **Fix:** persist a protected pressure on `field.cropQuality` at spray completion and have `potatoBlightQuality` prefer it; expose the pressure window in `scout_field`/`get_field_status`.

## P-02 — Medium — No counterfactual (OPEN)

- **Evidence [source-verified]/[committed-artifact]:** 134 lens ids in `lifecycle-drivers-environmental.ts`, none matching this prompt; `lensCounterfactualSpec` throws on unknown ids (`:1750-1757`).
- **Fix:** add a `cropLens` spec plus paired seed-1 NAV assertion.

## P-03 — Medium — Single-day pressure (OPEN)

- **Evidence [source-verified]/[runtime-probed]:** `crop-quality.ts:70` saturates moisture at 4 mm; `agronomy.ts:1026-1029` counts all prior potato seasons into a term capped at 0.25 (`crop-quality.ts:80-83`). Probe: wet flowering + 3 rotations = 0.99 vs dry/no rotation = 0.
- **Fix:** bounded consecutive-wet-day integral and forecast band.

## P-04 — Low — Grade authority disagreement (OPEN)

- **Evidence [source-verified]:** `crop-quality.ts:167-180` (cure grade) and `:1690-1702` (timing grade) run in different call sites (`crop-quality.ts:805-820` vs `crop-completion-harvest.ts:911-921`).
- **Fix:** one authoritative grade cap at harvest.

## Now resolved (verified in current source)

- **Dead/seam suspicion in the prompt:** `potatoBlightPressure` + `potatoBlightQuality` are live in `agronomy.ts`; `potatoBlightTimingAdjustment` and `potatoCureOutcome` are live at harvest and in the marketing/NAV path. Not a finding.
- **No forecast:** `potatoFieldCureForecast` exists (`crop-quality.ts:205-232`) and is published in `observe-views.ts:1495-1509`; resolved.
- **No blight observation:** `blightPressure` is published by `get_field_status` (`observability.ts:766-779`) and `scout_field` (`field-work.ts:657-658`); resolved.

## Recommended fix order

1. P-01 (close the intervention→pressure loop), 2. P-02 (real counterfactual), 3. P-03, 4. P-04.
