# Findings and fixes - seed-* / variety ids

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| S-1 | Medium | Five crops have no variety rows. | Add variety rows or document that the default is the only choice. | Positive: each crop has a ranked choice. Negative: an unknown crop id is refused. |
| S-2 | Low | `catalog/data/realism/seed_skus.json` is a stub. | Populate it or remove it. | Positive: realism SKU coverage is real. Negative: nothing reads a stub. |
| S-3 | Low | Duplicate variety ids in canonical ranking. | Deduplicate by id in `rankVarietiesCanonical`. | Positive: one row per variety. Negative: distinct ids unchanged. |
| S-4 | Low | Economics not evidenced. | Add a variety-choice lens. | Positive: the higher-yield variety pays. Negative: a cheap low-yield one does not. |
| FLW-02 | Medium | Flower population bands never set the persisted stand target. | Apply the band in `createCropStand` for flower crops. | Positive: flower stand target matches the catalog band. Negative: other crops unchanged. |

## Not re-reported (resolved in current source)
Flower variety rows exist; ordering, integer quantity, supplier lead, deposit, delivery, lot creation, crop-identity gate and at-most-once seed consumption are live.
