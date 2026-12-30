# Stage 4 — Live settlement path

**Status:** PARTIAL — whole-field pass, zoned harvest gap (F-01, F-02)

## Claim

`advancePestPressure` (from `agronomy.ts#pestPressureComponents`) and
`diseaseInfectionPressure` (from `crop-zones.ts#cropWeatherStress`) change
persisted crop quality and realised yield on the whole-field path. The harvest
grade path uses a *different* pressure (`cropQuality.blightPressure`). The
zoned harvest commit never applies the potato late-blight protectant settlement.

## Evidence matrix

| Gate | Anchor | Finding | Class |
|---|---|---|---|
| `advancePestPressure` live | `pests.ts:79`; called by `agronomy.ts:915` `pestPressureComponents` | Returns bounded `{weeds,insects,disease}`; when a profile is supplied only its guild is kept and scaled by `pestDegreeDayShare(profile, gdd)`. `fieldPestQuality` consumes it into `pestQ` → `cumulativeQuality` daily product → `biologicalYield`/`harvestedYield`. | source-verified |
| `diseaseInfectionPressure` live | `crop-zones.ts` `cropWeatherStress` (line ~2086); stored on stand by `agronomy.ts` telemetry | Feeds `settledProfile` selection and `fieldPestQuality` disease divisor `(1 + 0.5×infectionPressure)` on the whole-field path. | source-verified |
| Persisted disease state | `agronomy.ts` night pass: `cropQuality: fieldCropQuality('potato', blightPressure)` | Writes `cropQuality.blightPressure` after `potatoBlightPressure(...)`; persists across ticks (asserted by `invariants-sensing-marketing-water.ts` unit-interval check). | source-verified |
| Yield mutation | `agronomy.ts` `pestQ = fieldPestQuality(...) × potatoBlightQuality(blightPressure)` → daily `qualityProduct` | `potatoBlightQuality = clamp(1 − 0.6×pressure, 0.4, 1)`; a full outbreak collapses the pest channel to ~0.13 (floor 0.5 × divisor 1.5 × 0.4). | source-verified |
| Harvest grade mutation | `crop-completion-harvest.ts` potato branch (~1245) → `potatoBlightProtectantWindow` (`crop-completion.ts:1335`) + `potatoBlightTimingAdjustment` (`crop-quality.ts:2222`) | Unsprayed: pressure ≥0.55 → `valueFactor 0.6`, grade `sample`; ≥0.3 → `0.85`, `US No. 2`. In-window protectant: `valueFactor clamp(1−0.1p, 0.9, 1)`, grade `US No. 1` (or `US No. 2` if p>0.6). | source-verified |
| Lot persists cause | `crop-completion-harvest.ts:1474-1484`, `:1666` | `pestSettlementEconomics` stored as `lot.pestEconomics`; `diseaseFactor` folded into `settledValueFactor`; `diseaseGrade` folded into `worstGrade(...)`. | source-verified |
| Zoned harvest | `crop-zone-commit.ts:395` `settleZonedHarvest` — no `cropId === 'potato'` branch | `diseaseValueFactor = 1`, `diseaseGrade = null`; only `harvestQualityOverlay`→`potatoCureOutcome` applies a (weaker) cure grade; `potatoBlightProtectantWindow` never runs, so an in-window protectant earns no `US No. 1` protection. See F-01. | source-verified |

## Trace (whole-field)

1. Night: `cropWeatherStress` → `infectionPressure` (320 GDD / 10 h wetness) →
   `stand.infectionPressure`; `potatoBlightPressure` → `cropQuality.blightPressure`.
2. Agronomy: `settledProfile` = `potato_late_blight`; `fieldPestQuality` divides
   pest quality by `(1 + 0.5×infectionPressure)`, then multiplies by
   `potatoBlightQuality(blightPressure)`; product folds into
   `cumulativeQuality`.
3. Harvest: `blightPressure = max(cropQuality.blightPressure, solanaceous
   successor × 0.5)`; `potatoBlightProtectantWindow` looks for a completed
   fungicide within `predictedFloweringDay −10 … +14` (only when pressure ≥0.3);
   `potatoBlightTimingAdjustment` sets `diseaseFactor` and `diseaseGrade`;
   `settledValueFactor` and `worstGrade` reach the lot; `pestEconomics` is
   persisted on the lot.

## Findings

- **F-01 (High):** zoned potato harvest drops the protectant-window settlement.
- **F-02 (High):** the harvest grade path ignores the profile's GDD/wetness
  model in favour of `potatoBlightPressure`.
- `sclerotiniaDiseasePressure` / `sclerotiniaHarvestSettlement` are
  host-locked to `dry_bean`/`sunflower` (`sclerotiniaAffectsCrop`), so they do
  not apply to potato — correctly out of scope.
