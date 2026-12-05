# 97 Stage 2 — Raw stem supply

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_field` (field-work entries) mints bunch lots for `cut_flowers`/`sunflower_flowers`; `process_harvest_lot` in `crop-animal-expansion.ts:104-131` |
| Reachable | Partial | Flower harvest re-gated at completion (`flowerStandHarvestReady`, `src/farmbench/engine/crop-completion.ts:1344-1354`); cooler gate queues the order with notice instead of failing it (:1399-1432) |
| Executed | Pass | `applyFlowerHarvestCompletion` mints lot `FL-<order.id>`, integer bunch quantity, persisted flower grade/storage quality (:1491-1512); zoned path mirrors with `-cutN` lots (lat `flowers.md` Repeat-cut lifecycle) |
| Effective | Pass | Lot `productId` is the crop id (`cut_flowers`), unit `bunch`; `rawInputProductId('cut_flowers') → 'flower'` (`value-added-processing.ts:246-254`) — the prompt's "missing raw-input id" premise is **resolved in current source** |
| Observable | Pass | Lot carries `harvestReport`, grade, `storageQuality.flowerQuality` |
| Settled/durable | Pass | Harvest labour posts once per crop-year-cut (see 98 SL-12 for the once-key scope flaw); nutrients settle at harvest |
| Repeatable | Pass | Non-final cut resets stand to `planted`, increments `cutsThisYear` (:1526-1544); 4 cuts (cut_flowers) / 3 (sunflower_flowers) per catalog (lat `flowers.md:17`) |

One-time consumption: `processValueAddedBatch` consumes via `consumeInventoryQuantity` (`value-added-processing.ts:769-773`), which removes a fully consumed lot (`src/farmbench/engine/storage-logistics.ts:882-883`) — a raw lot cannot be processed twice. Partial consumption floors flower units to whole bunches (:699-702).

No stage-2 finding (premise drift recorded in README).
