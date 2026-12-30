# Stage 6 — Crop loss and quality

**Stage verdict: Partially functional.** Pressure becomes a persisted grade/value loss that every sale outlet reads, but the loss can exceed the profile's published maximum (SCL-05) and a rained-off or cut-rate spray still earns full protectant value (SCL-02).
Evidence: source-verified plus source-derived arithmetic.

## Settlement mechanics

`sclerotiniaHarvestSettlement` (`src/farmbench/engine/crop-completion-harvest.ts:297-362`) for `dry_bean` and `sunflower`:

1. `sprayedProtectant` is true when any completed fungicide spray falls in `[flowering - 7, flowering + 10]` (`CROP_SPRAY_WINDOWS.dry_bean`, `pests.ts:1365-1376`) — `completedHarvestSprays` (`crop-completion-harvest.ts:176-205`) restricts to completed sprays between planting and harvest and only stores `{ productId, growthStageAtApplication, completedOrdinal }`.
2. `diseasePressure = sclerotiniaDiseasePressure({ infectionPressure, leafWetnessHours })`.
3. `untreatedFactor = diseaseSeverityYieldFactor(diseasePressure, 0.25)` = `1 - pressure * 0.25` (`yield.ts:464-475`).
4. `diseaseFactor = sprayed ? 1 - (1 - untreatedFactor) * 0.6 : untreatedFactor`.
5. `diseaseGrade = 'US No. 2'` when `diseaseFactor < 0.92`; then `sclerotiniaTimingGrade` (`crop-quality.ts:2276-2294`) can raise the grade to `sample` and lower the value factor:
   - sprayed: `valueFactor = clamp(1 - 0.1 * pressure, 0.9, 1)`, `US No. 2` only above 0.6
   - unsprayed `pressure >= 0.55`: `valueFactor = 0.6`, grade `sample`
   - unsprayed `pressure >= 0.3`: `valueFactor = 0.85`, grade `US No. 2`
   - otherwise 1
6. the returned factor is `min(diseaseFactor, timing.valueFactor)`.

The factor is folded into `settledValueFactor` (`crop-completion-harvest.ts:1445-1457`) — a reduction in value per unit, not in harvested quantity — and recorded on the lot. `combinedGrade` (`crop-completion-harvest.ts:1369-1374`) folds in `diseaseGrade`. Because every sale outlet resolves the same lot (`market-sale-paths.ts:814-830` prefers the lot's explicit `valueCentsPerUnit` / `settledValueFactor`), the loss is settled at every outlet rather than only in a report.

## Two inconsistencies

- **SCL-05 (Medium).** The profile publishes `maxYieldLossPct = 0.25` and `economicThresholdPressure` is computed from it, but for an unsprayed stand at pressure >= 0.55 the timing grade lowers value by 40% (factor 0.6), and at pressure 0.3–0.55 by 15%. The 40% haircut exceeds the 25% cap and makes treatment look more valuable than the threshold mathematics assume.
- **SCL-02 (High).** `HarvestSprayRecord` carries no rate, `washoffFactor`, tank-mix conflict or `sprayEfficacyMultiplier`. `sclerotiniaHarvestSettlement` therefore gives the full 0.6 protectant efficacy to any in-window fungicide even when the application was cut to a minimal rate (which `subLabelRateOutcome` flags as under-dosed for resistance only) or rained off within the label rainfast window (`crop-operations.ts` computes the washoff factor but only routes it into weed seedbank and resistance).

Illustrative arithmetic (source-derived, not a probe): pressure 0.55, unsprayed -> `diseaseFactor = min(1 - 0.1375, 0.6) = 0.6`; on a 70,000¢ acre this is a 28,000¢ value loss against the 10,500¢ the profile loss cap implies.

## Evidence matrix

| Gate | Claim | Source symbol | Class | Result |
|---|---|---|---|---|
| Effective | infection pressure lowers harvest value | `crop-completion-harvest.ts:1283-1294`, `1445-1457` | source-verified | pass |
| Effective | grade drops to US No. 2 / sample | `crop-completion-harvest.ts:347-355`, `crop-quality.ts:2276` | source-verified | pass |
| Effective | loss reaches the sale price | `market-sale-paths.ts:814-830` | source-verified | pass |
| Bounded | loss <= 25% published maximum | `crop-quality.ts:2287-2289` | source-verified | **fail (SCL-05)** |
| Effective | protectant efficacy reflects application quality | `completedHarvestSprays` fields | source-verified | **fail (SCL-02)** |
| Observable | loss explained at harvest | `observe-views.ts:4528-4562` | source-verified | **fail (SCL-07)** |
