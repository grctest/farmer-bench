# 2 Raw supply — Partially functional (source-verified)

| Path | Evidence | Gate |
|---|---|---|
| Harvested crop lots → postharvest | `engine/postharvest.ts:processHarvestLot` consumes any inventory lot with `lotQuantityKg` known (kg/lb/cwt/t/bu/flower-bunch); zero-quantity rejected `:441`; crop-share reserved rejected `PRECONDITION_FAILED`+`settle_crop_share` `:444` | Executed ✓ |
| `manage_livestock collect unit=kg` raw milk/meat | lat `crop-operations#Value-added processing`: "collect with unit:'kg' mints gate-valid raw milk/meat"; tool description in `value-added-processing.ts:102` repeats it. `rawInputProductId` maps milk→milk, produce set→produce, meat set (meat,pork,lamb,graded-carcass,meat-chicken,beef,beef-calf,cull-cow,spent-hens,broiler)→meat, flowers→flower (`value-added-processing.ts:246`) | Reachable ✓ for milk/meat/produce/flower |
| `store_grain`/`manage_storage` | generic storage; not processing-specific | — |
| Arbitrary raw purchase | **No public tool buys arbitrary `milk`/`produce`/`meat` kg lots for processing found in source traced.** Supply must be grown/harvested or collected from own livestock. `processValueAddedBatch` also requires `source.valueCents>0` else `NO_PROVENANCE` (`:760`) — a lot booked at zero value cannot be processed at all | Reachable ✗ for buy-raw strategy |

Units/provenance: `rawLotQuantityKg` (`:262`) converts kg/lb/cwt and flower
bunches (via `flowerBunchesToPounds`); unknown unit ⇒ 0 ⇒ `INVALID_QUANTITY`.
Source herd withdrawal probed only for the lot's own `sourceHerdId`
(`:660-671` → `WITHDRAWAL_BLOCKED`). Lot identity preserved via
`processedFromLotId` on output and `sourceLotId` on batch.

Verdict: grow/collect path is real; a pure buy-raw-lots persona is not
supported — Medium (hidden prerequisite: valued source lot).
