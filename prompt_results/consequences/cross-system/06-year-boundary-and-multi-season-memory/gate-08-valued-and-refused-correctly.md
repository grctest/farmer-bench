# Gate 08 — Valued and refused correctly

Next-year buyers consume the same carried grade, hold, withdrawal and standing truth.

- Disease/withdrawal: `livestockSaleGate` plus `lotFoodSafetyBlock` /
  `livestockLotWithdrawalBlock` refuse a carried-diseased or withdrawn animal before cash.
- Lot grade/hold: `effectiveGradeForLot` and `sharedOutletLotBlock` read persisted stamps, not
  caller labels (`drying.ts:970-1064`, `food-safety.ts:904`).
- Standing: `buyerStandingBlock` reads the persisted standing key and can return
  `BUYER_SUSPENDED` before a quote (`buyer-standing.ts`).
- Receivables: `settleDueCollections` settles due collections on the same ledger truth
  (`marketing-contracts.ts:1002`).

Verdict: **pass** (source-verified outlet parity across the boundary).
