# Stage 1 — Identity and discovery (flower enterprise)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Bunch identity | `FLOWER_CROP_IDS` = `cut_flowers`, `sunflower_flowers`; `FLOWER_SALE_UNIT` bunch; oilseed `sunflower` excluded by `isFlowerCropId` | Pass |
| Distinct from oilseed | `sunflower` keeps a per-pound base price; `flowerLotMassPathRefusal` refuses bunch lots on mass paths with `FLOWER_BUNCH_ONLY_CODE` | Pass |
| Catalog yield/price | Bunch/ac ceilings and per-bunch prices in the crop catalog (`12,000` @ 650c for cut flowers; `5,400` @ 900c for ornamental sunflowers) | Pass |
| Enterprise resolution | `flowerEnterpriseBudget(state, cropId, yearIndex)` resolves both crops; `get_flower_enterprise_budget` returns `UNKNOWN_ID` for a non-flower crop | Pass |
| Provenance | Catalog flower provenance is `estimate`/`low` (documented), not a calibrated quote | Pass (declared) |

Trace: `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`; `src/farmbench/tools/registry/diversification.ts#get_flower_enterprise_budget`. No finding.
