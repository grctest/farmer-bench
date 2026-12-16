# Findings and fixes - broilers

All findings **source-verified**; no runtime probe. Shared findings also in
`01-beef-cow-calf/findings-and-fixes.md`.

## Resolved since prior audit

- Broiler maturity and late-sale gates: **resolved**. `BROILER_MIN_MARKET_DAYS` 49,
  `BROILER_LATE_SALE_AFTER_DAYS` 14 and `applyLateSaleDiscountCents` are live.
- Broiler phase-ration penalty: **resolved**. `BROILER_PHASES`, `broilerPhaseForAge` and
  `rationSwitchPenalty` are read from persisted age/composition.
- Manure handling wage for broilers: **still open** (BR-01).
- Disposal compounding escalation: **still open** (BR-02).

## BR-01 (Medium) - Manure handling wage is not posted for broiler batches

- **Where**: `src/farmbench/engine/livestock-tick.ts` Night swine-only block.
- **Fix / regressions**: see FB-02.

## BR-02 (Medium) - Disposal compounding is one-shot per death movement

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`.
- **Fix / regressions**: see FB-05.

## BR-03 (Low) - Pen-cleaning overdue is feedlot-only

- **Where**: `src/farmbench/engine/care.ts#penCleaningDueDays`.
- **Fix**: remove the species guard.

## BR-04 (Low) - Broiler maturity gate is skipped on three head-removal paths

- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
  (`allowImmatureLiveSale !== true` condition); callers passing `true`:
  `src/farmbench/tools/livestock/registry-livestock-depth.ts` (live auction/cull),
  `src/farmbench/tools/livestock/registry-livestock-sales.ts` (product-sale pickup),
  `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock`.
- **Evidence**: the maturity branch is bypassed on these paths. The design intends live auction and
  cull outlets to bypass market readiness only, but the product-sale pickup and shared live-head
  gate also bypass it, so an immature broiler can be processed through a product/cull path.
- **Ledger/NAV effect**: underweight birds settle at lower value without an explicit refusal.
- **Fix**: pass `allowImmatureLiveSale: true` only on the documented live-auction/cull outlet;
  keep the maturity gate on product pickup and processing.
- **Positive regression**: auction of a day-40 batch allowed with a lighter price.
  **Negative**: product pickup/processing of a day-40 batch returns `IMMATURE_BATCH`.
