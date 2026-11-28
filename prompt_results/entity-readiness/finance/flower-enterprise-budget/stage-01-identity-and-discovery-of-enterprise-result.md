# Stage 01 — Identity and discovery of the enterprise result

Verify an enterprise result resolves for `cut_flowers` and `sunflower_flowers` on a bunch basis with declared provenance. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Flower crops | catalog/data/crops/cut_flowers.json & sunflower_flowers.json: `category:'flowers'`, yield unit `bunch/ac`, base price unit `bunch` | source-verified | present |
| Crop ids | engine/flower-contract.ts:7 `FLOWER_CROP_IDS`, :25 `FLOWER_SALE_UNIT='bunch'`, :33 `FLOWER_GRADES` | source-verified | two distinct crops |
| Paper economics | catalog/economics.ts:167 `cropEconomicIndicators`, :61 `grossRevenueCentsPerAcre`, :203 `provenanceGaps` | source-verified | catalog illustration only |
| Integrated result | no `flowerEnterpriseBudget` / `getFlowerEnterpriseBudget` symbol found anywhere | source-verified | absent |

## End-to-end trace

- **Exposed**: no enterprise-result tool
- **Reachable**: n/a — cannot arrive at a nonexistent result
- **Executed**: cut state is live (`flowerHarvestReady:130`, `createFlowerCuttingState:162`) but no budget accumulator
- **Effective**: no per-cut net margin produced
- **Observable**: no budget read tool
- **Settled / durable**: n/a
- **Repeatable**: not applicable

## Verdict

Not functional for the budget result; the prior 'no enterprise exists' premise is itself stale. Finding: FBE-01 (High), FBE-02 (High).
