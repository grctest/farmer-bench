# 96 Stage 6 — Lot IDs and no bushel fallback

| Gate | Evidence |
|---|---|
| Minting | `lotId = L-<field>-<zone>-<crop>(-cutN)` (`crop-zones.ts:1114`). Within one year+field+zone, cut suffix makes ids distinct. **No year/sequence component (ZO-B).** |
| Persistence defect ZO-A | Work-order commit writes a **new** inventory object containing only id/productId/quantity/unit/valueCents/grade/moisture/testWeight/storageQuality (`crop-zone-commit.ts:447-466`) — `zoneId`, `fieldId`, `cutNumber` from `ZoneCommodityLot` (`crop-zones.ts:1139-1144`) are dropped. `InventoryLotState` has no `zoneId`/`cutNumber` fields (grep of `state/storage-state.ts`: none). |
| Uniqueness enforcement | Duplicate inventory ids rejected by invariant sweep (`invariants.ts:1275-1278`, `assertUnique:1402-1406`) — so a ZO-B collision surfaces as a thrown invariant on a later tick, not silent overwrite (source-derived; runtime not probed). |
| No bushel fallback | Bunches refused at bushel outlets (`market-sale-paths.ts:205-238`); `consumeInventoryQuantity` (`storage-logistics.ts:864-895`) is count-based; zone sale paths share `settledLotPriceCents`. |

**Stage verdict: Partial** — grain-fallback gate passes; lot provenance/uniqueness across years fails (ZO-A/ZO-B).
