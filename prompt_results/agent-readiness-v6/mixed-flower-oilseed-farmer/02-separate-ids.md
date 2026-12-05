# 95 Stage 2 — Separate IDs

| Gate | Evidence |
|---|---|
| Identity | `CROP_IDS` 17 ids incl. `sunflower`, `cut_flowers`, `sunflower_flowers` (`schemas.ts:43-61`); closed `FLOWER_CROP_IDS` subset (`:68`); `isFlowerCropId` rejects oilseed (`flower-contract.ts:67-69`). Catalog load enforces annual life, per-cut GDD, flowering windows, bunch yield/price, ornamental flag (`catalog/crops.ts:146-183`). |
| Lot namespace | Whole-field flower lots `FL-${order.id}` (`crop-completion.ts:1492`) — MX-05 confirmed, disjoint from grain `L-` lots. Zoned flower lots `L-<field>-<zone>-<crop>-cutN` (`crop-zones.ts:1114`) embed crop id; oilseed zone lots lack `-cutN`. No shared id can mint for both enterprises on the same order/zone. |
| Provenance | Flower lots carry `handlingClass:'ornamental'`, null moisture/test-weight, florist grade (`crop-completion.ts:1441-1452,1491-1512`); oilseed lots carry lb/test-weight truth. |

**Stage verdict: Functional (source).** Prompt §3.2/§4 absence claims are stale.
