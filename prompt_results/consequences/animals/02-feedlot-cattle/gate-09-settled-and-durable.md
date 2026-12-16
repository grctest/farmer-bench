# Gate 9 - Settled and durable

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Settlement**: head and book value removed by
  `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; proceeds offset by removed book
  value (`#livestockSaleBookValueEntries`); `graded-carcass` inventory lot carries provenance
  (`#processedLotProvenance`); commission/yardage/shrink through
  `src/farmbench/engine/livestock-processing.ts#cullSettlementCents`, `#auctionSale`;
  `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Once-only guards**: processor slot ledger key; auction settlement; treatment ids; disposal
  keys.
- **Durability**: ledger, inventory and herd persist across snapshot/replay and year rollover;
  NAV reads the same state (`computeNav`, `forcedLiquidationNav`).
- **Double-post checks**: dispatcher idempotency key + `invokeBatch` rollback; duplicate queue
  submission refused by the slot ledger.

Result: **PASS**.
