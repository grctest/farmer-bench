# Input supplier counterparty — findings and fixes (source-first re-audit)

Status re-derived from current source. Evidence class for every item is **source-verified** unless marked otherwise.

### Open — I-02 (Low) — Stale availability comment claims a 0.9 neutral factor

`input-market.ts:622-623` says "a neutral record yields the published 0.9 factor, never the hard-coded full 1.0". The code uses `supplierStandingFactor = supplierScore / 100` (`:626`) → 0.5 at neutral 50 for availability, while the price path uses `reputationServiceFeeMultiplier(50) = 1.0` (`:627-628`, computed as `2 - reputationPriceMultiplier(50)` at `reputation.ts:124-126`). The comment is wrong on both numbers.

- **Fix:** `src/farmbench/engine/input-market.ts:622-623` — document 0.5 availability at neutral score and 1.0 service-fee at neutral score (or cite the constants by symbol).
- **Positive regression:** a neutral-quote order's availability equals catalog stock × 0.5, not × 0.9.
- **Negative regression:** the comment still names 0.9; the doc test must fail after the fix.

### Resolved — I-01 (was High) — Multiple input suppliers now hold independent standing [source-verified]

`COUNTERPARTY.inputSupplier = 'input_supplier'` (`reputation.ts:41`) still exists as the fallback key, but the single-global-key gap no longer reproduces:
- `reputation.ts#inputSupplierReputationKey:309-313` builds `input_supplier:<supplierId>`.
- `reputation.ts#getInputSupplierReputationScore:315-324` reads the per-id key, falling back to the global key only when no per-id record exists.
- `reputation.ts#recordInputSupplierStanding:333-363` writes the per-id key (seeded from the global baseline) and mirrors the delta to the global key.
- Live callers: `input-market.ts:624-625` (availability + price), `input-market.ts:400-405` (cancellation dock, using `order.supplierId`), `input-supplier-standing.ts:34-39` (settlement credit, `supplierId` argument), `input-market.ts:918`.

Residual caveat (documented, not a separate finding): the mirror at `reputation.ts:356-362` means an id-less supplier falling back to the global key inherits deltas credited to id'd suppliers.

## Other resolved items (not open findings)

- **Availability is no longer hard-coded full 1.0** — `input-market.ts#inputAvailability` consumes the persisted score (`:626`, `:631`). [source-verified]
- **Quote is priced by standing** — `reputationServiceFeeMultiplier` applied at `input-market.ts:627-628,737`. [source-verified]
- **Standing writable once per settled order and docked once on cancellation** — `input-supplier-standing.ts#withSupplierSettlementStanding:24-53` (`:918`) and `input-market.ts:392-413`. [source-verified]
- **Single-writer authority exists** — `reputation.ts#recordInputSupplierStanding:333-363`. [source-verified]
