# Stage 07 — Growth and monitoring

**Verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `get_field_status` / `get_observation` publish population fields (`targetPlantsPerAcre`, emerged population), `stage`, `gddAccrued`, `gddTarget`, `predictedFloweringDay`, `waterStressKy`/`etDeficit*`, frost-escape, hail/frost flags, `cureForecast`, `replantRecommended` and stone risk | `src/farmbench/engine/observe-views.ts:5351,5965-6060`; `src/farmbench/engine/observe.ts:6082-6100` | source-verified |
| Executed | Stand creation and advance: `createCropStand` → `advanceCropStandTick` (live per-day, GDD gated by trafficable + thermal gate), `stageForStandGdd`, `photoperiodFactor`, `dailyQualityProduct` (geometric stress channel product) | `src/farmbench/engine/phenology.ts:446,654,751,882,1146`; `src/farmbench/engine/agronomy.ts` daily pass | source-verified |
| Effective | Daily quality product consumes climate stress (blight quality `potatoBlightQuality`, N sufficiency, ET deficit, weed/pest, compaction/pH, rotation); cumulative quality drives harvest yield and the cure/grade curve. Stand advance is blocked on untrafficable/thermal-gated days | `src/farmbench/engine/agronomy.ts:1760-1800`; `src/farmbench/engine/phenology.ts#dailyQualityProduct:882` | source-verified |
| Effective | `cureForecast` (`potatoFieldCureForecast`) is computed from persisted soil temp, days delayed, blight pressure (or 1−cumulativeQuality), cumulative quality and stone load, and publishes `predictedGrade` + `storability` before harvest | `src/farmbench/engine/crop-quality.ts#potatoFieldCureForecast:243`; `src/farmbench/engine/observe-views.ts:5371` | source-verified |
| Observable | Spray-window alert fires only when in-window and pressure ≥ 0.3; the persisted per-field `blightPressure` is **not** published as a numeric field-status value; scouting (`scout_field`) can surface disease pressure and a treatment decision from observations | `src/farmbench/engine/pests.ts#cropSprayWindowAlert:1421`; `src/farmbench/tools/registry/info-economy.ts:810`; `src/farmbench/engine/observe-views.ts` | source-verified |
| Effective | `field.cropQuality.blightPressure` is overwritten with the latest Night's pressure rather than kept as a season peak; cumulative quality nonetheless captures the season's blight via `potatoBlightQuality` | `src/farmbench/engine/agronomy.ts:1578,1596`; `src/farmbench/engine/crop-quality.ts:131` | source-verified |

## Trace notes

- Stages for potato are the canonical ladder planted → emergence → vegetative → flowering → grain_fill (tuber bulking) → mature, at GDD fractions 0 / 0.15 / 0.5 / 0.7 / 0.95 (mature). "Predicted tuber bulking" is reachable via `stage` + `gddAccrued/gddTarget` + `predictedFloweringDay`, and `cureForecast` gives the lift-today grade forecast.
- Missing observation: the numeric blight pressure the prompt explicitly names ("get_field_status publishes ... blight pressure") is not in the field record. An agent must wait for the ≥0.3 in-window alert or scout to see pressure. See F-06.

## Relevant findings

- F-06 (Medium): blight pressure not published in `get_field_status`; stored value is last-night, not peak.
