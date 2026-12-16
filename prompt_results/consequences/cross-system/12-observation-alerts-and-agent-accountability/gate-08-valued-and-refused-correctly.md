# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- Sale/disposal gates use persisted truth regardless of whether a warning was shown or ignored: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- No alert suppresses reality: the alert layer reads state; it does not write a gate.
- No caller flag clears a gate: attestation keys are dropped (`src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`).
- Refusals surface as domain results, not harness faults: `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `#canonicalToolCode`.
