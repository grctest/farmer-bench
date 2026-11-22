# Stage 2 — Stage tracking

The persona needs heat to be applied at anthesis rather than to a calendar date. That requires the GDD clock to actually reach a `flowering` stage that the heat path can read. It does: `stageForGdd` is live and `createAgronomySystem` reads `stage === 'flowering'` in two places. What is missing is any *forward* projection of when anthesis will arrive, and any audit trail tying a heat event to the sensitive stage.

## What works

- `stageForGdd(gdd, target)` (`src/farmbench/engine/phenology.ts:211-225`) maps `gdd/target` to `planted` (<0), `emergence` (<0.15), `vegetative` (<0.5), **`flowering` (0.5–0.7)**, `grain_fill` (<0.95), `mature` (≥0.95). It is called from `advanceCropStandTick` (`:294`), so every completed night tick recomputes stage from accrued GDD.
- GDD accrual is real and weather-driven: `quarterlyCropGdd` (`agronomy.ts:468-496`) calls `gddForDay` (`phenology.ts:188-208`) on local field weather; the stand advances through `advanceFieldCrop` (`agronomy.ts:1136-1174`) and `gddAccrued` is written into field state at `:860`. A fixed-seed season therefore passes through `flowering` for a normally planted crop. [[lat.md/crops#Crop development]]
- The flowering stage has a *live consumer*: pollination is applied only when `field.cropStand?.stage === 'flowering'` (`agronomy.ts:731-744`), and the heat-kill gate also requires that stage (`agronomy.ts:1100-1107`). So anthesis is genuinely identifiable rather than nominal. [[lat.md/precision-agronomy#Beneficial insects]]
- Quality integration is stage-independent but real: `dailyQualityProduct` folds six clamped quality channels into `cumulativeQuality` (`phenology.ts:340-379,539-573`), which becomes harvest yield (`crop-completion.ts:786-789`). [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- **No forward flowering projection.** `get_field_status` shows `gddAccrued` and present `stage` but not `gddTarget` or days-to-stage (`observe.ts:172-190,667-707`). `stageForGdd` itself is exported in `api-manifest.json:909` but has no observation-side caller that predicts the date. The agent cannot know *when* the flowering window opens until it is already in it.
- **Stage vocabulary split breaks the calibrated heat curve.** `stageForGdd` returns `'flowering'`; `FLOWERING_HEAT_RULES.stage` is `'VT_R1'` (corn), `'R1_R2'` (soybean) or `'anthesis'` (small grain) and `floweringHeatYieldFactor` (`timing-curves.ts:457-475`) returns neutral 1 unless `stage === rule.stage`. `yield.ts#waterStressStageFor` (`:151-173`) already performs exactly this mapping for water stress, but nothing does it for heat. [[lat.md/crops#Planting timing and weather losses]]
- **No stage-transition alert.** `buildObservation` (`observe.ts:885-969`) emits no alert when a stand enters `flowering`, so the sensitive window is invisible in the prompt unless the agent polls `get_field_status` every round.
- **No hot-day counter.** The calibrated heat rules key off `minimumHotDays` (1 corn, 4 soybean, 1 small grain; `timing-curves.ts:432-454`), but no consecutive-hot-day accumulator exists on the stand. The live kill gate checks only today's `tMaxC` plus yesterday's `thermalQuality` (`agronomy.ts:1100-1103`), so multi-day heat at anthesis is not integrated as the calibration specifies.

## How to fix

- Add a pure `daysToStage(stand, forecastGddPerDay)` helper in `phenology.ts` and publish `predictedFloweringDay`, `gddToFlowering` and `gddTarget` in `FieldObservation` (`observe.ts:172-190`) so the agent can aim a planting date.
- Reuse `waterStressStageFor` (or a shared `calibratedStageFor(cropId, standStage)` helper) to translate `flowering` → `VT_R1`/`R1_R2`/`anthesis` before calling `floweringHeatYieldFactor`; keep one canonical mapping in `phenology.ts` or `yield.ts`.
- Add a bounded consecutive-hot-day counter to `CropStand` and an entering-`flowering` alert in `buildObservation` with `enablingTool: 'get_weather_forecast'`.

## Evidence

Source-verified: `phenology.ts:188-225,294,340-379,539-573`; `agronomy.ts:468-496,731-744,860,1100-1107,1136-1174`; `timing-curves.ts:432-475`; `yield.ts:151-173`; `observe.ts:172-190,667-707,885-969`; `api-manifest.json:909`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
