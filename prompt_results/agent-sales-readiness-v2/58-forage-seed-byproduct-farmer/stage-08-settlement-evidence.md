# Stage 8 - Settlement and evidence: does the value land?

## Source-traced value flow

1. Hay cut/bale: work-order completion writes forage lots and inventory (`forage.ts:1223+`, `crop-quality.ts`).
2. Storage: nightly spoilage/combustion consumes inventory and posts balanced losses (`forage.ts:680-860`).
3. RFV test: cash expense to `crop_protection` (`forage.ts:1329-1385`), then a seeded revaluation of the lot after 3 days.
4. Sale: `sell_forage` posts cash for the consumed lot at the engine price (RFV/spoilage/book value + certification premium).
5. Seed: purchase only, with a forfeitable deposit; no sale outlet.
6. Byproducts: real lots sold through `sell_product`/specialty/Night fills/bulk lots.

The value lands in cash and inventory; it is not notice-only.

## Fixed-seed evidence

The prompt asks for a `--seed 1` 365-day probe. This batch is source-only, so no probe was run and no observed transcript is claimed; runtime is **not re-probed**. A reproducible probe would be: seed 1, bale hay, `manage_forage action=test`, wait 3 days, compare `manage_forage status` RFV and `sell_forage` revenue against an untested lot, and attempt to sell a seed lot (expect `NOT_SELLABLE` with `enablingTool: order_input`).

## Assessment

All value paths are source-traced and real. The one medium finding is discoverability: the `sell_forage_byproduct` opportunity points seed/byproduct holders at `sell_forage`, which cannot settle them (F1).
