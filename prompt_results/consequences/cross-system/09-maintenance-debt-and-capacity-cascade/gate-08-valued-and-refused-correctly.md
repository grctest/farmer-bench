# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- Repair/resale/auction consume the same condition: `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`, `#withRecomputedResale`, `#realisticResaleValueCents` (committed-artifact shows the as-of quote can be lower than un-haircut NAV - a disclosed basis split, not a caller mint).
- Collateral: `src/farmbench/engine/lender.ts#lienSaleGuard`, `#borrowingBaseCents`, `#eligibleCollateralCents`, `#recordLienRelease`.
- Caller condition/price keys are dropped: `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`.
- Custom work is gated on real evidence: `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`; `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence` (`NO_WORK_EVIDENCE`).
- No caller-supplied value was found to raise a machine's sale or collateral value.
