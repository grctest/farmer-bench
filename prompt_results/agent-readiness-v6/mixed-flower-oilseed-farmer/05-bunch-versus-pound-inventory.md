# 95 Stage 5 — Bunch versus pound inventory

| Gate | Evidence |
|---|---|
| Units | Flowers: `FLOWER_SALE_UNIT='bunch'`, yield `bunch/ac`, price ¢/bunch (`flower-contract.ts:25-26`; JSONs). Oilseed: 2,200 lb/ac ceiling, 25¢/lb (`sunflower.json:59-68`). `isFlowerCropId('sunflower')` false. |
| Minting | `harvestToInventory` rounds quantity to integer and requires safe-integer (`harvest.ts:846-852`); flower lots minted bunch-integer, oilseed lb lots keep published unit. |
| Consumption | `consumeInventoryQuantity` throws on over-draw, pro-rates value (`storage-logistics.ts:864-895`) — shared by sale paths, unit-agnostic count arithmetic. |
| No bu fallback | `bushelOnlyLotBlock/CropBlock` fail-close every bushel outlet for flower lots (`market-sale-paths.ts:205-238`); `lotQuantityKg` converts bunches only via catalog net weight (0.8/1.2 lb) for mass paths (`postharvest.ts:461-517`), never as sale unit. `isRootWeightUnit` (`storage-logistics.ts:137`) does not include `bunch`. |

**Stage verdict: Functional (source).** Strongest separation gate in this persona.
