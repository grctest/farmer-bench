# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- Post-recovery value consumes persisted grade/condition: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.
- Residual discount applies: `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` with `#DEFAULT_GRADE_DISCOUNT` for unknown/`_downgraded` labels; `#worstGrade` resolves stacked grades to the deepest haircut.
- Caller-supplied grade/condition/price is discarded (`src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`).
- No premium relabel path was found.
