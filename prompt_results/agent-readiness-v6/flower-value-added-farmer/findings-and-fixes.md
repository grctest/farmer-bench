# 97 Findings and fixes (ranked)

Runtime not re-probed; all claims **source-verified** unless labelled otherwise.

## VA-07 — Critical — `processed_*` cannot be sold in a production run

- Evidence: `createMarketState` seeds prices only from defaults + crop catalog (`src/farmbench/engine/markets.ts:383-423`; `src/farmbench/engine/scenario.ts:640-648`). `spotQuoteForLot('processed_bouquet')` → base price 0 (:748-762). `sellSpotLot` throws `UNPRICED_CROP` when the quote is 0 (:867-871). Test suite manually seeds the price to make sales work (`tests/unit/tools/wave-a-value-added.test.ts:60-68`) — committed-artifact evidence the seam is missing in production.
- Exact fix: in `src/farmbench/engine/markets.ts#createMarketState`, seed a price profile per `PROCESSING_LINES` kind (`processed_<kind>` at `salePriceCentsPerKg`, unit `kg`); and in `spotQuoteForLot`/`sellSpotLot`, accept `finishedGoodPriceCentsPerKg(productId)` as the authoritative quote for `processed_*` lots (the `allowOrnamental` analogue), so a missing market row cannot zero the register. Wrap `sellFinishedGoodLot` in `src/farmbench/tools/registry/markets.ts` so a `ToolInputError` returns its code instead of relying on dispatcher classification.
- Proposed + regression: fresh `createRun` (no manual price seeding) → build bouquet line → `process_value_added_batch` on a bunch lot → `sell_direct processed_bouquet` returns `OK` with `revenueCents > 0`.
- Proposed − regression: spoiled `processed_bouquet` lot → `sell_direct` returns `EXPIRED_PRODUCT`, cash/inventory unchanged; caller `priceCents: 1000000000` echoed in `ignoredArgs` and does not change revenue.

## VA-08 — High — direct outlet caps finished-good pay at booked cost; status advertises register revenue

- Evidence: `settledLotPriceCents` payable `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (`src/farmbench/engine/market-sale-paths.ts:609-612`); `sell_direct` passes `valueCents: lot.valueCents` (`src/farmbench/tools/registry/market-channels.ts:1078-1089`); booked value = raw + processing costs (`value-added-processing.ts:763-768`). Status tool advertises register `expectedRevenueCents` (`src/farmbench/tools/registry/value-added-processing.ts:169-181`).
- Exact fix: in `market-channels.ts` `sell_direct`, when `finishedPrice !== undefined`, omit `valueCents` from the `settledLotPriceCents` input (grade/default path) so payable follows the register quote; keep the book-value cap for non-finished lots.
- Proposed + regression: process a bunch lot (booked < register) → `sell_direct` revenue equals register × quantity (channel premium/standing applied), greater than booked value.
- Proposed − regression: a lot with booked value above register still caps at register; spoiled lot pays 0.

## VA-06 — Medium (still open) — no catalog `processed_*` rows; prices are code-only

- Evidence: `value-added-processing.ts:49-52` admits "the product catalog has no `processed_*` rows yet"; grep finds no `processed_bouquet|processed_wreath|processed_dried_flowers` in catalog JSON.
- Exact fix: add `processed_<kind>` product rows under `src/farmbench/catalog/data/products/` (price, unit `kg`, provenance `estimate/low`) and validate them against `PROCESSING_LINES.salePriceCentsPerKg` in the catalog loader; seed market profiles from the catalog (with VA-07).
- Proposed + regression: catalog check passes with the new rows; fresh run sells a processed lot at the catalog price.
- Proposed − regression: tampered catalog price diverging from the register is rejected by catalog validation.

## VA-11 — Medium — `sell_product` hidden on non-livestock farms

- Evidence: `LIVESTOCK_ONLY_TOOLS` includes `sell_product` (`src/farmbench/tools/registry.ts:732-742`); `availableToolsForState` hides it without the livestock domain (:760-762). The batch tool itself directs users to `sell_product` for dairy/meat lines.
- Exact fix: in `availableToolsForState`, exempt `sell_product` when `state.extendedSystems?.valueAdded?.lines.length > 0` (or remove it from the set and let its handler's finished-good branch gate on lot kind).
- Proposed + regression: flower-only farm with a bouquet line sees `sell_product` in available tools and can sell a conforming lot.
- Proposed − regression: farm with no lines and no livestock still does not see `sell_product`.

## VA-10 — Medium — value-added status hides remaining daily capacity

- Evidence: `get_value_added_status` returns `lines/batches/profiles/finishedLots` only (`registry/value-added-processing.ts:159-205`); contrast `get_postharvest_status` `capacityRemainingKgByLine` (`registry/crop-animal-expansion.ts:157-166`).
- Exact fix: aggregate `processedTodayKgByLine` (already persisted, `value-added-processing.ts:863-872`) into `capacityRemainingKgByLine` in the status handler.
- Proposed + regression: after a batch, status shows `capacityKgPerDay − processedKg` for that line.
- Proposed − regression: a new day resets remaining capacity to the profile value.

## VA-09 — Low — provenance readout loses fully-consumed raw lots

- Evidence: readout searches current inventory for `processedFromLotId` (`src/farmbench/tools/registry/quotes.ts:610-617`); full consumption deletes the raw lot (`src/farmbench/engine/storage-logistics.ts:882-883`); batch `sourceLotId` is not consulted.
- Exact fix: in `get_lot_provenance`, fall back to the `valueAdded.batches` record (`sourceLotId`/`sourceProductId`) when the raw lot is absent, and report the batch's stored source product.
- Proposed + regression: fully consume a bunch lot → provenance still names the raw lot id/product.
- Proposed − regression: unknown lot id returns `NO_SUCH_LOT`/empty rows, not a fabricated source.
