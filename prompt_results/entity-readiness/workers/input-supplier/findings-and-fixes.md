# Input supplier counterparty — findings and fixes

### I-01 — High — One global supplier key cannot represent multiple input suppliers

The single `input_supplier` key is read at `input-market.ts:622` for every product supplier, so outcomes cannot be attributed to a specific supplier.

**Fix:** Add product-supplier ids to the catalog and resolve `input_supplier:<id>` in `placeInputOrder`.

**Positive regression:** Two suppliers keep independent scores and quotes.

**Negative regression:** Orders through two suppliers move one score; test must fail after fix.

### I-02 — Low — Stale availability comment claims a 0.9 neutral factor

`input-market.ts:620-621` describes a 0.9 factor but the code uses 0.5 for availability and 1.0 for price at neutral.

**Fix:** Correct the comment at `input-market.ts:620-621`.

**Positive regression:** Neutral quote equals catalog base.

**Negative regression:** Neutral quote is 0.9× base; test must fail after fix.