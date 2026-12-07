# Stage 5 - Traceability

Check `traceabilityComplete`; does an incomplete chain change acceptance, or only
emit a notice?

## Trace

`traceabilityComplete(lot)` (`src/farmbench/engine/food-safety.ts:382`) requires a
stable id + productId and a recorded origin (seed lot, processed-from lot,
harvest report or origin object).

Where it is a **gate**:

- Livestock raw-product sale: `TRACEABILITY_INCOMPLETE` before any residue draw
  (`tools/livestock/registry-livestock-sales.ts:650-665`).
- Finished-good sale: `finishedGoodSaleBlock` (`food-safety.ts:414`), used at
  `tools/registry/w3-read-tools.ts:465` and value-added processing
  (`value-added-processing.ts:444`).
- Residue foreign-matter risk input (`food-safety.ts:328`).

Where it is **advisory**: the grain `sell_spot` path does not read it; observation
publishes `traceable` and `provenanceLotId` (`observe-views.ts:867-868`) and
quotes expose it (`tools/registry/quotes.ts:623`). The module comment
(`food-safety.ts:373-380`) states explicitly that this is intentional: grain lot
truth is priced by `settledLotPriceCents`, not a second traceability gate.

## Evidence matrix

| Context | Effect | Source | Evidence |
|---|---|---|---|
| Livestock raw sale | hard block | registry-livestock-sales.ts:650-665 | source-verified |
| Finished goods | hard block | food-safety.ts:414; w3-read-tools.ts:465 | source-verified |
| Residue draw | foreign-matter risk | food-safety.ts:328 | source-verified |
| Grain spot | advisory only (by design) | observe-views.ts:867; food-safety.ts:373-380 | source-verified |

## Assessment

Implemented and consequential for animal/finished products; advisory for grain by
documented design. No defect found here.
