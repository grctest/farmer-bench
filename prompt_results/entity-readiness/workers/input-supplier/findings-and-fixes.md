# Input supplier counterparty — findings and fixes

Ranked by severity; status re-derived from current source.

### I-01 — High — One global supplier key cannot represent multiple input suppliers (STILL OPEN)

`COUNTERPARTY.inputSupplier = 'input_supplier'` (`reputation.ts:41`) is a single global record. `input-market.ts:622` reads that one score for every product supplier, and `input-supplier-standing.ts#withSupplierSettlementStanding` credits the same key for every settled order. The input catalog has per-product suppliers, so a poor outcome with supplier A is attributed to supplier B's quote and availability.

**Fix:** Add supplier ids to the input catalog and resolve `input_supplier:<supplierId>` at `input-market.ts#placeInputOrder` for the availability factor (`:622`), service-fee multiplier (`:624-625`) and settlement credit (`input-supplier-standing.ts#withSupplierSettlementStanding`); keep the global key as a fallback for catalog rows without an id.

**Positive regression:** Two suppliers keep independent scores; an order through A changes only A's quote.

**Negative regression:** An order through A moves B's score; the test must fail after the fix.

### I-02 — Low — Stale availability comment claims a 0.9 neutral factor (STILL OPEN)

`input-market.ts:620-621` says "a neutral record yields the published 0.9 factor, never the hard-coded full 1.0". The code uses `supplierStandingFactor = supplierScore / 100` (`:623`) → 0.5 at neutral 50 for availability, while the price path uses `reputationServiceFeeMultiplier(50) = 1.0` (`:624-625`). The comment is wrong on both numbers.

**Fix:** `src/farmbench/engine/input-market.ts:620-621` — document 0.5 availability at neutral score and 1.0 service-fee at neutral score (or cite the constants by symbol).

**Positive regression:** A neutral-quote order's availability equals catalog stock × 0.5, not × 0.9.

**Negative regression:** The comment still names 0.9; test must fail after the doc fix.

## Resolved items (not open findings)

- **Availability is no longer hard-coded full 1.0** — `input-market.ts#inputAvailability` consumes the persisted score (`input-market.ts:622-628`). [source-verified]
- **Quote is no longer unpriced by standing** — `reputationServiceFeeMultiplier` applied at `input-market.ts:624-625,737`. [source-verified]
- **Standing is writable once per settled order and docked once on cancellation** — `input-supplier-standing.ts#withSupplierSettlementStanding:12-51` (called `:915`) and `input-market.ts:392-411`. [source-verified]
- **Single-writer authority exists** — `reputation.ts#recordInputSupplierStanding:316-322`. [source-verified]
