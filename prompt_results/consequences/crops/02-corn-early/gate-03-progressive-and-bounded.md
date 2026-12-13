# Gate 3 - Progressive and bounded

Yield, stand, disease, moisture and spoilage losses must worsen with exposure under
clamps and integer settlement.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night agronomy pass; harvest; storage |
| Registration/availability predicate | Standing stand or stored lot |
| Handler | `advanceCropStandTick`, `applyHarvestCompletion`, `advanceStoredCropQuality`, `advancePestPressure` |
| Engine mutation | Bounded GDD/stage, quality product 0..1, delay shatter/moisture loss, pest graduated share, storage grade steps, continuous-corn factor (hybrid counts as corn in `yield.ts`) |
| Scheduler/Night caller | `createAgronomySystem`; storage Night pass |
| Persisted state | Stand quality/yield, lot moisture/grade, pest pressure, history |
| Observation/alert | Yield limiters, bin risk, pest alerts |
| Recovery action | Timely harvest, drying, spray |
| Buyer/disposal gate | Grade/moisture at sale |
| Ledger/NAV settlement | Lot value |
| Exact source symbol | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`; `src/farmbench/engine/pests.ts#pestGraduatedLossShare`; `src/farmbench/engine/yield.ts#continuousCornFactorForHistory` (:62-68) |
| Evidence class | source-verified |

## Assessment

**Pass.** All degradation is clamped and monotone. The hybrid counts as corn for the continuous-corn ceiling (`yield.ts#consecutiveCornSeasons` :50-56), so alternating `corn`/`corn_early` cannot dodge that particular penalty.
