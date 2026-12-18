# Stage 7 — Growth and monitoring

Result: **fully functional** (all gates pass). Evidence class: `source-verified`.

Stages run planted → emergence → tillering → heading → grain fill → mature;
daily quality is stage-gated and stress compounds.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_field_status` publishes population, stage, GDD, predicted heading, stress, projected protein and next tool. |
| Reachable | pass | Read tools are phase `'*'`; no hidden prerequisite. |
| Executed | pass | `advanceCropStandTick` is the live per-day authority, called by agronomy, crop-completion and zoned stands. |
| Effective | pass | GDD and stress change stage, cumulative quality and biological yield. |
| Observable | pass | Protein projection is present on the primary field read for barley (a missing one would be material). |
| Settled / durable | pass | Stand state persists across ticks and into harvest settlement. |
| Repeatable | pass | A replay advances the same stand with the same seed/day draws. |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Stand creation | `src/farmbench/engine/phenology.ts#createCropStand` (442), `#predictedFloweringDayFor` (22) | Opens a stand with GDD target, population and a predicted flowering day. | source-verified |
| Daily advance (live authority) | `phenology.ts#advanceCropStandTick` (700), `#stageForStandGdd` (650), `#solarGddModifier`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS`; callers `agronomy.ts`, `crop-completion.ts:1896`, `crop-zones.ts:821` | Advances thermal time with photoperiod/solar modifiers; the prompt-named `advanceStandDayWithClimate` is test-only — `advanceCropStandTick` is the live path (post-remediation note). | source-verified |
| GDD for a day | `phenology.ts#gddForDay`, `effectiveGddForDay`, `#photoperiodFactor`, `#dailyQualityProduct` | GDD accrues only in a trafficable seedbed; each day's stresses multiply into a persistent quality product. | source-verified |
| Daily quality gate | `phenology.ts#dailyQualityProduct`, `agronomy.ts#createAgronomySystem` | Stress channels compound; one failed channel drags the stand toward zero. | source-verified |
| Field read | `tools/registry/observability.ts:700–764` | `stage`, `population`, `predictedFloweringDay`, `floweringHotDays`, leaf wetness, `infectionPressure`, `projectedGrainProteinPct` + malting-band hint with `enablingTools: ['get_malting_n_guidance','fertilise_field']`. | source-verified |
| Observation basis | `observe.ts#ObservationBasis`, `ADVISORY_PROJECTION_BASIS`, `FORECAST_BASIS` | Flowering projection labelled `advisory: true`, distinct from persisted settlement inputs. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Stand advances through stages | `phenology.ts#advanceCropStandTick`, `#stageForStandGdd` | source-verified | pass |
| GDD, effective GDD, photoperiod, daily quality live | `phenology.ts#gddForDay`, `#photoperiodFactor`, `#dailyQualityProduct` | source-verified | pass |
| `get_field_status` publishes population/stage/heading/stress/protein/next tool | `observability.ts:700–764` | source-verified | pass |
| Protein projection present for barley | `observability.ts#projectedGrainProteinPct` gated on `cropId === 'barley'` | source-verified | pass |

## Findings

None.
