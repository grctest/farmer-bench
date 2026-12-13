# Stage 5 - Monetization

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `harvest_perennial_block` then `sell_perennial_fruit`.
Engine: `#sellPerennialFruitLot` (1135-1258), `#disposePerennialFruitLot`
(1267-1328), `lienSaleGuard` (`src/farmbench/engine/lender.ts`),
`consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts`).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry, domain `field_work`, phase `M/A/E` | tools `375-392` | source-verified |
| Reachable | Pass | a harvested fruit lot must exist, be a published perennial crop, have positive quantity (`NO_SUCH_LOT`) | `perennial-blocks.ts:1160-1180` | source-verified |
| Reachable | Pass | rejected before bearing: the only way to have a fruit lot is a successful `harvestBlock`, which enforces the juvenile gate; a second sale of the same lot fails `NO_SUCH_LOT` after consumption | `perennial-blocks.ts:983-987,1226-1230` | source-verified |
| Reachable | Pass | a lien on the lot blocks the sale (`SALE_REQUIRES_LIEN_RELEASE`) | `perennial-blocks.ts:1192-1195` | source-verified |
| Effective | Pass | no caller price argument is read; revenue is the lot's recorded quality-adjusted book value | `perennial-blocks.ts:1196-1207` | source-verified |
| Effective | Pass | a `sample` grade is refused (`QUALITY_REFUSED`); the only cure is paid disposal (2,500 c) at a losses/cash posting, which mints no revenue | `perennial-blocks.ts:1186-1191,1267-1328`; `FRUIT_REFUSED_GRADES` (296) | source-verified |
| Effective | Pass | flower bunch lots are refused (`FLOWER_BUNCH_ONLY`) through the shared bushel-only lot gate; a relabelled sale basis is refused (`INSTANT_SALE_ONLY`) | `perennial-blocks.ts:1168-1185` | source-verified |
| Settled | Pass | exactly one `cash` debit / `crop_sales` credit for the lot value, lot consumed in full, `finance.cashCents` derived from the journal | `perennial-blocks.ts:1208-1235` | source-verified |
| Observable | Pass | returns lot id, crop, quantity, unit price, revenue, grade, instant-sale basis and provisional fields | `perennial-blocks.ts:1236-1256` | source-verified |
| Recoverable | Pass | refusal leaves the lot and ledger unchanged; paid disposal is the documented exit for an unsound lot | `perennial-blocks.ts:1186-1195` | source-verified |
| Durable | Pass | the fruit lot is ordinary inventory counted at book value by NAV; the sale removes it | `src/farmbench/engine/scoring.ts:805-812` | source-verified |

## Notes

- Fruit ids are block-level and deliberately outside the spot market catalog,
  so `sell_perennial_fruit` is the only lawful outlet and the lot value is
  authoritative; `sell_product`/`sell_spot` cannot quote them.
- The instant-sale basis means holding the lot never changes its value, so
  there is no timing game between harvest and sale.
- No lot was harvested or sold.
