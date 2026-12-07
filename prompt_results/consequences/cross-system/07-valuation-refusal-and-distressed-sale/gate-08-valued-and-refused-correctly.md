# Gate 08 — Valued and refused correctly

Every outlet consumes the same grade, condition, withdrawal, quarantine, safety and standing
truth; refusal codes surface as domain refusals, not harness faults.

- `settledLotPriceCents` is the single settlement authority: persisted DON/germination/bruise/
  moisture and crop refusal override the caller grade, then contract refusal applies
  (`market-sale-paths.ts:474-577`).
- Grade haircuts read `GRADE_DISCOUNTS` with `DEFAULT_GRADE_DISCOUNT` for unknown labels
  (`grade-discounts.ts:21-73`).
- Unit gate: `bushelOnlyLotBlock` (`market-sale-paths.ts:283-304`).
- Shared-outlet parity: `sharedOutletLotBlock` covers donation, neighbour sale, insurance,
  water (`food-safety.ts:904`; callers `community.ts:294,423`, `insurance.ts:99`,
  `water-rights.ts:409`).
- Livestock: `livestockSaleGate` with `lotFoodSafetyBlock`/`livestockLotWithdrawalBlock`.
- Lien: `fishLienSaleGuard` (`lender.ts:834`).
- Standing: `buyerStandingBlock` before any quote (`buyer-standing.ts`).

Residual risk: F-01 unknown-grade default. Verdict: **pass with a hardening gap**.
