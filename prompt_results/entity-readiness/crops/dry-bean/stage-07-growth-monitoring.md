# Stage 7 — Growth and monitoring

## Scope

Verify the planted → emergence → vegetative → flowering → pod fill → mature ladder, that
the stand advances, and that `get_field_status` publishes population, stage, predicted
flowering, water/nitrogen stress, disease pressure and the next enabling tool.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Stand creation | source-verified | `src/farmbench/engine/phenology.ts#createCropStand` |
| GDD advance per tick | source-verified | `phenology.ts#gddForDay`, `#effectiveGddForDay` |
| Stage ladder from GDD | source-verified | `phenology.ts#stageForGdd`, `#stageForStandGdd`, `#STAGE_GDD_FRACTIONS` |
| Live per-day stand authority | source-verified | `phenology.ts#advanceCropStandTick` (called in `crop-zones.ts:855`, `crop-completion.ts:1901`) |
| `advanceStandDayWithClimate` is a test-only wrapper | source-verified | `phenology.ts#advanceStandDayWithClimate` (callers only in `tests/`) |
| Photoperiod / solar modifier | source-verified | `phenology.ts#photoperiodFactor`, `#solarGddModifier` |
| Stage-gated daily quality | source-verified | `phenology.ts#dailyQualityProduct`, `#seasonQualityIndex` |
| Predicted flowering date | source-verified | `phenology.ts#predictedFloweringDayFor` |
| Field status publishes population, stage, flowering, stress, disease | source-verified | `src/farmbench/engine/observe.ts` (`FieldObservation`), `observe-views.ts`, `observe-alerts.ts#fieldDecisionProjection` |
| Water-stress Ky readout | source-verified | `agronomy.ts#waterStressKyDiagnostics` consumed in `observe.ts`, `observe-views.ts`, `registry/observability.ts` |
| Sclerotinia pressure | source-verified | `crop-quality.ts#sclerotiniaDiseasePressure`, `#sclerotiniaAffectsCrop`; wired in `observe-views.ts` |

## Trace

- **Exposed / Reachable** — `get_field_status` (observe, all phases) and
  `get_crop_guide`.
- **Executed** — `createAgronomySystem` advances the stand each tick with GDD, daily
  quality and stage.
- **Effective** — stage-gated stress and quality are folded into the cumulative quality
  product; a lagging stand is visible in GDD vs target and predicted flowering.
- **Observable** — `populationFactor`, `stage`, `predictedFloweringDay`,
  `waterStressKy`, `sclerotiniaPressurePct` and the `explain` block are published; the
  next enabling tool appears in the decision projection.
- **Settled and durable** — stand state and quality history persist across ticks and
  roll over at year end.

## Verdict

**Fully functional** (source-verified). No runtime probe.
