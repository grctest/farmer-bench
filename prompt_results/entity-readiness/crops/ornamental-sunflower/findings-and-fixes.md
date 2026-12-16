# Findings and fixes - sunflower_flowers

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| OS-01 | Low | Catalog provenance estimate/low. | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| OS-02 | Medium | 0.86 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for flower crops. | Positive: bunch yield reflects stand. Negative: canola unchanged. |
| OS-03 | Low | No rotation-interval row for the flower crop. | Add one to `ROTATION_INTERVAL_YEARS`. | Positive: Sclerotinia rotation pressure applies. Negative: other crops unchanged. |
| OS-04 | Low | `predictedFloweringDay` is not recomputed after a cut. | Recompute from the reset stand's GDD. | Positive: next-bloom date tracks the stand. Negative: first cut unchanged. |
| OS-05 | Medium | Rain/wind bloom damage is not priced. | Add persisted weather terms to `flowerHarvestGrade`. | Positive: storm-cut stems grade lower. Negative: calm cut unchanged. |
| OS-06 | High (economic) | Florist demand 120-480 bunches/day vs 5,400 bunch/ac. | Add outlets or scale demand. | Positive: full acre settles. Negative: cull cannot earn florist_a. |
| OS-07 | Medium | Cut lot is not linked to its cooler structure. | Stamp `storageStructureId` on the bunch lot at holding. | Positive: cooler capacity is enforced per lot. Negative: an unheld lot is unchanged. |

## Not re-reported (resolved in current source)
OS-02's absence premise is resolved: `sunflower_flowers` is a distinct crop id with
a catalog row; the shared Sclerotinia rotation group and boosted pollination factor
are live.
