# Findings and fixes - flower seed and plugs

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| FL-01 | Medium | Plug trays are purchasable but not accepted by the planting path (`isSeedProductId` excludes them). | Admit plug ids in the seed identity (or add `isPlugProductId`) and consume them at plant order. | Positive: a plug lot plants. Negative: a plug cannot plant a different crop. |
| FLW-02 | Medium | Flower population bands never set the persisted stand target. | Apply the band in `createCropStand` for flower crops. | Positive: stand target matches the catalog band. Negative: other crops unchanged. |
| FLW-03 | Low | No flower saved-seed/hybrid guard. | Refuse relicensing for hybrid flower SKUs. | Positive: a hybrid cannot be saved. Negative: an open-pollinated lot can. |
| FLW-05 | Low | Economics not evidenced. | Add a flower seed-cost lens. | Positive: seed cost is visible in the budget. Negative: no invented revenue. |

## Not re-reported (resolved in current source)
Flower seed/plug SKUs and crop ids exist, population bands are present, planting identity prevents cross-crop aliasing, and ordering/deposit/delivery/lot creation are live.
