# Stage 5: Minimum standard

**Auditor question.** Trace WELFARE_MINIMUM_STANDARD; is falling below it enforced on delivery?

## Design claim

Delivery below the welfare floor should be rejected, not just disapproved.

## Source-verified evidence

`engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD=50` (`:20`) is re-exported by `engine/livestock-processing.ts:32` and aliased as `DELIVERY_WELFARE_FLOOR` (`:276`). `processorDeliveryAcceptance` (`:703`) adds `welfare below processor floor` to `reasons`, making `accepted=false`; `tools/registry/markets.ts:1294-1311` returns `DELIVERY_REJECTED` before posting a receivable. `tools/livestock/registry-livestock-depth.ts:533-541` also gates live-animal depth sales on the same constant.

## Runtime / artifact evidence

Source-verified caller chain; no rejected delivery in the seed-1 crop-only year.

## Verdict

**WORKS — enforced at delivery with a fail-closed result code.**

## Fix

None.

