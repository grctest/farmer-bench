# Stage 6 — Heat at flowering

**Stage verdict: Fully functional.** Predicted and actual flowering are derived
from GDD/vernalization/photoperiod, flowering-stage heat produces a real
stage-specific loss folded into daily quality, and the persisted quality reaches
harvest valuation and every sale outlet. **Evidence class: source-verified**;
no runtime probe. No finding is raised in this stage.

## Development and flowering projection

| Symbol | Role | Source |
|---|---|---|
| `src/farmbench/engine/phenology.ts#createCropStand` | Opens stand with GDD target, base/upper temps, planting day/year, vernalization flag | `crop-completion.ts:1107-1140` |
| `phenology.ts#gddForDay`, `#stageForGdd`, `#stageForStandGdd` | Advance thermal time and map to stage; `stageForStandGdd` is the current owner | `agronomy.ts` per-tick pass |
| `phenology.ts#vernalizationProgress`, `#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `#photoperiodFactor`, `#solarGddModifier` | Gate thermal advance; winter wheat long-day response; `chill-photoperiod.ts#dayLengthHours` authority | lat.md crops.md, phenology.ts |
| `phenology.ts#dailyQualityProduct` | Geometric product of stress channels — one failed channel drags quality toward zero | `agronomy.ts` quality fold |
| `phenology.ts#predictedFloweringDayFor` | Planting-day projection at `CALIBRATED_DAILY_GDD`; advisory, published via `get_field_status`/observation with assumed rate | lat.md crops.md, `observe.ts` |
| `phenology.ts#projectedAnthesisDayPercentiles`, `#frostEscapeProjectionFor` | p10/p50/p90 anthesis and maturity-to-frost margin | `observe.ts` (advisory) |
| `agronomy.ts#quarterlyCropGdd`, `#chillingHoursSincePlanting`, `#photoperiodResponseClassForStand`, `#SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` | Per-tick GDD and regime/season-shift application | `agronomy.ts` |

## Stage-specific heat loss is live, not cosmetic

- `timing-curves.ts#FLOWERING_HEAT_RULES` and `#floweringHeatYieldFactor` define
  graded-loss and kill bands per crop/stage, with a shared hot-day counter.
- `crop-kill-gates.ts#evaluateCropKillGates:140-184` calls
  `floweringHeatYieldFactor(heatGroup.crop, heatGroup.stage, tMaxC,
  floweringHotDays)` only when `input.stage === 'flowering'`; hot days increment
  at night, reset on a cool day, and `FLOWERING_HEAT_MINIMUM_HOT_DAYS_DEFAULT`
  gates kill.
- `agronomy.ts:1869-1920` calls `evaluateCropKillGates` each tick with field
  local `tMaxC`, persists `floweringHotDays`, and copies
  `verdict.floweringHeatFactor`.
- `agronomy.ts:2020-2031` multiplies `floweringHeatFactor` with
  `frostSurvivalFactor × gradedFrostFactor` into `thermalQuality`, which is
  one channel of `dailyQualityProduct` → stand `cumulativeQuality`.
- `crop-kill-gates.ts` kill verdict sets `stage: 'failed'`, `dailyQuality: 0`,
  `cumulativeQuality ≤ 0.02` (`agronomy.ts:1922-1935`).

## Persisted quality → yield → grade → sale outlet parity

| Step | Symbol | Evidence |
|---|---|---|
| Biological yield | `yield.ts#yieldPotential` (catalog max × soil-class × planting fitness × seed quality × population), `#biologicalYield` (potential × `cumulativeQuality`) | source-verified |
| Harvest grading | `harvest.ts#harvestGrade`, `crop-quality.ts#harvestQualityOverlay`, `crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| Lot identity | `harvest.ts#harvestToInventory` stamps engine-derived bruise/sprout/variety/programme identity on one lot | source-verified |
| Single sale quote | `markets.ts#spotQuoteForLot`, `#sellSpotLot`, `drying.ts#effectiveGradeForLot`, `market-sale-paths.ts#settledLotPriceCents`, `#saleRefusalFor` | source-verified |
| All outlets | spot/direct/elevator/forward/specialty paths read the same persisted lot quality; caller prices are filtered by `IGNORED_SALE_PRICE_ARGS` and `REJECTED_PRICE_ARG_KEYS`; `cropQualityRefusal` blocks a refused lot at every outlet | lat.md crop-operations.md, marketing-channels.md |

The advisory calculator `timing-curves.ts#lodgingLossFactor` and
`yield.ts#waterStressFactor` are explicitly labelled with
`ADVISORY_LOSS_FACTOR_LABELS` and have no settlement caller; the live paths are
`yield.ts#lodgingStressFactor` and `#etDeficitYieldFactor`. No cosmetic-only heat
path was found.

## Observation

`observe-views.ts#harvestExplainView` publishes a bounded `explain` block beside
the stand using the same helpers harvest completion calls, so the flowering-heat
loss is visible without a parallel computation; extent capped by
`MAX_EXPLAIN_YIELD_LIMITERS` (`lat.md/crops.md`, source-verified). Forecast heat
risk is available pre-flowering through `get_weather_forecast` and the projected
anthesis date, both labelled advisory.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — no dedicated heat tool needed; observed through `get_field_status` / `get_crop_guide` / forecast reads | Registry |
| Reachable | Pass — heat risk observable before flowering | Observation symbols |
| Executed | Pass — `evaluateCropKillGates` runs on the agronomy tick with local tMax | `agronomy.ts:1869` |
| Effective | Pass — multiplies thermalQuality → cumulativeQuality → biological yield → lot value | `agronomy.ts:2020`, `yield.ts#biologicalYield` |
| Observable/recoverable | Pass — `harvestExplainView`, anthesis percentiles, advisory labels | `observe-views.ts` |
| Settled/durable | Pass — quality persisted on stand and lot; survives tick/rollover via lot record and harvest summaries | `harvest-summary.ts` |
| Repeatable/economical | Pass — deterministic hot-day counter, shared by whole-field and zoned stands | `crop-kill-gates.ts`, `crop-zones.ts:726` |

## Material claims

- **source-verified**: every mutation and read in the chain above.
- **not re-probed**: no dispatcher call and no harvest sale executed.
