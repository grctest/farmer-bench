# Findings and fixes - pumpkin

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PU-01 | Low | Catalog provenance estimate/low (`pumpkin.json`). | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| PU-02 | Medium | No pumpkin entry in `WATER_STRESS_KY`; drought uses a generic fallback. | Add a stage-aware pumpkin Ky band (e.g. flowering/fruit set) to `src/farmbench/engine/yield.ts#WATER_STRESS_KY`. | Positive: flowering drought cuts yield more than the generic fallback. Negative: another crop's Ky is unchanged. |
| PU-03 | Low | Uptake baseline and catalog ceiling disagree in mass terms. | Reconcile or document the reference. | Positive: ceiling lot exports baseline removal. Negative: mid-yield lot unchanged. |
| PU-04 | Medium | 0.85 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for pumpkin or remove the field. | Positive: realised yield reflects stand. Negative: canola unchanged. |
| PU-05 | Low | The 25,000 lb x 4c figure (~$1,000/ac) dwarfs the ~$600/ac contract estimate; neither is a profitability claim. | Label both as illustrations in the guide. | Positive: agent sees the range and its caveat. Negative: one figure is treated as expected revenue. |
| PU-06 | Low | No fixed-seed pumpkin economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |

## Not re-reported (resolved in current source)
Pollination sensitivity for pumpkin is live in the bee/pollination path reaching
harvest value.
