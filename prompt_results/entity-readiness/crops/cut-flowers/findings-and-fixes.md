# Findings and fixes - cut_flowers

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| CF-01 | Low | Catalog provenance estimate/low. | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| CF-02 | Medium | 0.82 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for flower crops or remove the field. | Positive: realised bunch yield reflects stand. Negative: canola unchanged. |
| CF-03 | Low | No final-planting day or rotation-interval row. | Add both to the canonical tables. | Positive: the flower window is enforced and rotation pressure applies. Negative: other crops unchanged. |
| CF-04 | Medium | Rain damage at cut is hardwired to 0. | Add a rain term to `flowerHarvestGrade` from persisted weather during the cut. | Positive: cutting in rain lowers grade. Negative: dry cut unchanged. |
| CF-05 | High (economic) | Florist demand 120-480 bunches/day vs a 12,000 bunch/ac ceiling. | Add wholesale/cull outlets or raise demand; keep capacity unit-aware. | Positive: a full acre's bunches can settle. Negative: a cull lot cannot earn florist_a. |
| CF-06 | Low | Cooler capacity is not checked at cut booking. | Enforce `flowerCoolerCapacityGate` on the harvest work order. | Positive: over-capacity cut is refused. Negative: a fitting lot is accepted. |
| CF-07 | Low | No fixed-seed flower economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |

## Not re-reported (resolved in current source)
CF-02's absence premise is resolved: `cut_flowers` is in `CROP_IDS` with a complete
row and `applyFlowerHarvestCompletion`; the cooler asset, capacity gate and
`hold_flowers` handler are live.
