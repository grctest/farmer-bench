# Stage 7 — Growth and monitoring

Verdict: **partially functional**. Evidence: source-verified.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_observation`, `get_crop_guide`, `get_grid_status`. |
| Reachable | pass | stands seeded at planting; no hidden prerequisite. |
| Executed | pass | `advanceCropStandTick` is the live per-day authority (`phenology.ts#700`); `advanceStandDayWithClimate` is test-only. |
| Effective | partial | GDD/stage/quality advance and stand-age factor is live, but the default zoned stand never ages or regrows (AF-26-01) and decay is outside the horizon (AF-26-06). |
| Observable | partial | age/stage/cut index published, but no `standAgeFactorNextYear` or cure outlook. |
| Settled/durable | pass | quality history and cutIndex persist across ticks. |
| Repeatable | partial | second cycle blocked in default mode. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Stand creation with valuation terms | `phenology.ts#createCropStand:442`; `crop-completion.ts:1117-1182` (perennial kind, expectedCuts 4, standLife 4) | source-verified |
| GDD per day and stages | `phenology.ts#gddForDay:508`, `#stageForGdd:534`, `#stageForStandGdd:650`, `#stageForStandGdd` authority | source-verified |
| Forage stages planted→establishment→vegetative→bud→bloom→dormancy | `phenology.ts#alfalfaForageStageForGdd:551`; published `observability.ts:1998-2006` | source-verified |
| Stand advances per day with climate | `phenology.ts#advanceCropStandTick:700` (called `crop-completion.ts:1896`, `crop-zones.ts:821`); `agronomy.ts#effectiveGddForDay:1196` | source-verified |
| Photoperiod / vernalization gates | `phenology.ts#photoperiodFactor:1095`, `#vernalizationProgress:1063`; only long-day wheat uses them | source-verified |
| `dailyQualityProduct` stage/quality gating | `phenology.ts#dailyQualityProduct:831` | source-verified |
| `predictedFloweringDayFor` advisory | `phenology.ts:22`, `CALIBRATED_DAILY_GDD:12`, field status annotation as advisory | source-verified |
| Establishment factor year 1 | `crop-quality.ts#alfalfaEstablishmentFactor`, applied at `crop-completion.ts:1066` | source-verified |
| Stand-age decay live | `crop-quality.ts#alfalfaStandAgeFactor:595`; `agronomy.ts:2047-2052`, `crop-quality.ts#alfalfaForageQuality:611` | source-verified |
| Field status publishes population/age/stage/bloom/water stress/next tool | `observability.ts#getFieldStatus` alfalfa block 1005-1025; `observe-views.ts#fieldDecisionProjection` | source-verified |
| Zoned stand is annual 1-cut | `crop-zones.ts#zoneValuationFor:461-477`, `#plantZone:574` | source-verified |

## Complete trace

- **Exposed/schema**: read-only status tools; phase `'*'`.
- **Reachable/executed**: `createAgronomySystem` walks stands at each tick,
  accrues quarter-day GDD through `effectiveGddForDay`, and closes the daily
  quality accumulator at Night.
- **Effective**: `cumulativeQuality` and `biologicalYieldPerAcre` persist;
  `alfalfaStandAgeFactor` enters `managementQuality` every tick and the forage
  grade at harvest. In the default zoned path the stand is annual and is
  removed after one harvest, so ageing/regrowth are not exercised.
- **Observable/recoverable**: `standAgeYears`, `standAgeFactor`,
  `expectedCutsPerYear`, `cutIndex`, `forageStage`, predicted bloom, water
  stress and enabling tools are published; grid status for precision views.
- **Settlement/NAV**: growing vs perennial bucket chosen by `stand.valuation.kind`
  (`scoring.ts:1487-1498`); zoned annual stands use `growingCropValueCents`.
- **Repeatability**: AF-26-01/AF-26-06 limit perennial repetition.
- **Findings**: AF-26-01 (Critical), AF-26-06 (Medium).
