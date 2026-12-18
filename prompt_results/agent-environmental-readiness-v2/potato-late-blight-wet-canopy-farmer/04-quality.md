# Stage 4 — Quality

**Question.** Do `potatoBlightQuality` and the timing adjustment reach harvest grade and cure
outcome?

## What works (source-verified)

- `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` = `clamp(1 − 0.6*pressure, 0.4, 1)`
  (`:109-112`). It is applied live in the agronomy tick:
  `pestQ * (blightPressure === undefined ? 1 : potatoBlightQuality(blightPressure))`
  (`agronomy.ts:1756-1758`), which feeds the stand's daily quality product / `cumulativeQuality`.
  This is real settlement input, not an advisory calculator.
- `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` (`:139-203`) turns `soilTempC`,
  `daysDelayed`, `blightPressure`, `cumulativeQuality`, `daysBeforeMaturity` and an excess-N factor
  into `grade`, `curingDays`, `storability` (0.45–0.95) and `storageLossPctPer30Days` (1–12).
  Blight penalty is `blight * 0.3` on storability, and `blight >= 0.55` forces `sample` grade.
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (`:961-998`) calls
  `potatoCureOutcome` with the persisted `field.cropQuality.blightPressure` (falling back to
  `1 - cumulativeQuality`) and returns `valueFactor = clamp(0.75 + storability*0.25, 0.8, 1)`,
  a grade (bruise ceiling from `stoneLoad`/digger), and `curingDays`/`storability` on the lot's
  storage quality. This is consumed at harvest completion (`crop-completion-harvest.ts`,
  `quality` block) and by `harvestExplainView` in `observe-views.ts`, so observation and lot agree.
- `potatoBlightTimingAdjustment` reaches harvest as shown in Stage 3 (`crop-completion-harvest.ts:1178-1188`,
  `:1367-1372`, `:1448-1464`). `worstGrade([... quality.grade ...])` includes the overlay grade,
  so both the quality product and cure outcome are represented in the final lot grade.
- Storage consequences continue after harvest: `advanceStoredCropQuality`
  (`crop-quality.ts:1264-1631`) ages the root lot; for potato it applies a cellar-rot multiplier
  (`rootCellarConditionMultiplier`, `potatoCellarRotSharePct`), bruise floor, and regrades via
  `regradedRootGrade`. So blight-derived storability and bruise persist into NAV through storage
  shrink.
- **design-intent:** `lat.md/crops.md#Crop quality and rotation memory` names
  `potatoBlightQuality` and `potatoCureOutcome`; `lat.md/crops.md#Yield and harvest` documents
  `harvestQualityOverlay`, grade/moisture floors and the single lot-mint choke point.

## Gaps (source-verified)

- **Two grade authorities with no published resolver.** `potatoBlightTimingAdjustment.grade` and
  `potatoCureOutcome.grade` (via `harvestQualityOverlay.grade`) both contribute. The harvest code
  only adopts the timing grade when it is `sample` or `US No. 2`
  (`crop-completion-harvest.ts:1186-1188`), then `worstGrade` resolves across `quality.grade`,
  `harvestGradeForCrop`, malting/sprout/cracked grades, etc. (`:1448-1464`). There is no single
  documented potato-specific worst-of with provenance recording *which* source set the final
  grade, so an agent comparing the observation (`cureForecast`) to the lot can see a different
  grade than the one paid.
- `potatoFieldCureForecast` (`crop-quality.ts:221-248`) reuses `potatoCureOutcome` but adds stone
  load as synthetic `daysDelayed`/`blightPressure`/`cumulativeQuality` adjustments; it is a
  forecast, and the forecast-vs-settled parity for stony ground is not published on the readout.

## Fix

- `src/farmbench/engine/crop-completion-harvest.ts`: introduce one
  `resolvePotatoGrade({ timingGrade, cureGrade, bruiseCeiling, elevatorGrade })` in
  `crop-quality.ts` that returns `{ grade, sources }`, call it once for both the lot and
  `harvestQualityOverlay`/`harvestExplainView`, and stamp `gradeSources` on the lot so sale,
  observation and recap cite the same authority.
- Keep `potatoBlightQuality` as the single live yield/quality drag and ensure the timing
  adjustment only prices *timing*, never a second pressure discount (see Stage 3 fix), so the two
  channels cannot double-credit a protectant.
- Publish the forecast's stone adjustments on `cureForecast` basis metadata so the agent can
  reconcile forecast and settlement.

## Evidence

`crop-quality.ts#potatoBlightQuality :109-112`, `#potatoCureOutcome :139-203`,
`#potatoFieldCureForecast :221-248`, `#harvestQualityOverlay :961-998`,
`#advanceStoredCropQuality :1264-1631` · `agronomy.ts:1756-1758` ·
`crop-completion-harvest.ts:1178-1188, 1367-1372, 1448-1464` ·
`observe-views.ts:3480-3521` (cure forecast) · `lat.md/crops.md#Crop quality and rotation memory`,
`#Yield and harvest`.
