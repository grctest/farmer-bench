# Stage 7 — Growth and monitoring

**Verdict: fully functional.** All claims source-verified. (Superseded symbol
names from the prompt are current: `advanceStandDayWithClimate` is test-only;
`advanceCropStandTick` is the live per-day authority.)

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| `createCropStand` opens a stand with valuation terms | `phenology.ts#createCropStand:466-478`; `advanceCropStandTick` live per-day authority (current implementation notes) | source-verified |
| GDD per day / stage | `phenology.ts#gddForDay`, `#stageForGdd:542-547`, `#stageForStandGdd:650-676` | source-verified |
| Daily advance under climate | `agronomy.ts#createAgronomySystem`; `quarterlyCropGdd`; `phenology.ts#solarGddModifier`; `VERNALIZATION_REQUIRED_CHILLING_HOURS` (not applicable to pumpkin) | source-verified |
| Effective GDD / photoperiod | `phenology.ts#effectiveGddForDay`, `#photoperiodFactor`; `agronomy.ts#photoperiodResponseClassForStand` | source-verified |
| Daily quality product stage-gated | `phenology.ts#dailyQualityProduct:955-976`; `qualityHistory`, `cumulativeQuality` | source-verified |
| Machine stages: planted → emergence → vegetative → flowering → grain_fill → mature | `phenology.ts#STAGE_GDD_FRACTIONS:180-190`, `#stageForGdd:542-547`; guide aliases vine=vegetative, fruit set=flowering/grain_fill (`observability.ts:2026-2027`) | source-verified |
| `get_field_status` publishes population, stage, predicted flowering, pollination status, water/N stress, next tool | `observability.ts:737` (harvest enabling tool), `:765-829` (pollination block), `:2619-2724` (N/water enabling tools), `:892-905` (maturity/frost), `observe-views.ts#harvestExplainView` (`pollinationPct` at `:3323-3324`) | source-verified |
| Bloom/pollination deficit observable when it matters | `observability.ts:767-770` gates the block on `stage === 'flowering' && pollinationSensitivity > 0`; pumpkin sensitivity 1 | source-verified |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `get_field_status`, `get_observation`, `get_crop_guide`, `get_soil_report`, `get_nutrient_status`, `get_work_windows`, `scout_field` observe reads. Stand telemetry lives inside `FieldObservation` (`observe.ts#FieldObservation`). |
| **Reachable** | A planted stand exists after a bound plant order; no hidden prerequisite for the reads. |
| **Executed** | `agronomy.ts#createAgronomySystem` calls `advanceCropStandTick` each tick, folding soil temperature, trafficability, water/nitrogen stress, pollination factor, heat and hail into `dailyQualityProduct` and `qualityHistory`. `runTick` orders agronomy before observation. |
| **Effective** | `cumulativeQuality` becomes `biologicalYield` at harvest (`yield.ts#biologicalYield`) and the value factor (`crop-quality.ts#harvestQualityOverlay`). Pollination factor at flowering and at harvest share `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-17`), so a placed hive yields identical service at both gates. |
| **Observable / recoverable** | Pollination block publishes factor, shortfall %, hives required/effective, `bloomSprayHiveRisk` and `enablingTool: manage_bees`/`spray_field`; yield-limiter block publishes `yieldLimiters`, `qualitySplit`, `pollinationPct` (advisory, observation-only). No missing bloom/pollination observation for pumpkin. |
| **Settled / durable** | Stand telemetry and quality history are persisted and validated by `state/invariants.ts:1199-1222` (bounded pollination factor accumulator). |
| **Repeatable** | Same seed/day advances identically; `stageForStandGdd` is a pure function of persisted GDD and target. |

No open finding specific to this stage.
