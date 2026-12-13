# Gate 3 - Progressive and bounded

Yield, stand, moisture, spoilage and pest losses must worsen with elapsed time under
clamps and integer settlement, with no instant reset.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night agronomy pass; harvest completion; storage bin tools |
| Registration/availability predicate | Standing stand or stored lot |
| Handler | `advanceCropStandTick`, `applyHarvestCompletion`, `advanceStoredCropQuality`, `advancePestPressure` |
| Engine mutation | GDD accrual bounded by stage target; daily quality geometric product 0..1; `shatterLossFactor` and `moistureCoupledHarvestLossPct` grow with delay; storage grade steps down with age/moisture; pest loss share graduates with consecutive days; continuous-corn factor 1/0.95/0.90/0.85 |
| Scheduler/Night caller | `createAgronomySystem`; Night storage pass; market system |
| Persisted state | Stand quality/yield, lot moisture/grade, pest pressure, field history |
| Observation/alert | Yield-limiter explain block, bin risk readouts, pest alerts |
| Recovery action | Timely harvest, drying/aeration, spray |
| Buyer/disposal gate | Grade/moisture consumed at sale |
| Ledger/NAV settlement | Lot value falls with grade/quantity |
| Exact source symbol | `src/farmbench/engine/timing-curves.ts#shatterLossFactor` (:720), `#lodgingLossFactor` (:743, advisory); `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` (:373-402); `src/farmbench/engine/pests.ts#pestGraduatedLossShare` (:128); `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Evidence class | source-verified |

## Assessment

**Pass.** Every degradation leg is clamped (quality product, 0..1 pest share, bounded storage loss 0.95 cap) and monotone with exposure. No path restores yield for free; aeration/drying only stops further loss.
