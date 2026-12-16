# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- First effect is persisted lot/herd/machine/buyer state: grade and hold (`src/farmbench/engine/state/storage-state.ts#InventoryLotState`), withdrawal ticks (`HerdState.treatments`), standing (`src/farmbench/engine/buyer-standing.ts#getBuyerStanding`), lien markers (`src/farmbench/engine/lender.ts#recordLienRelease`), scheduled tickets (`src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`).
- Sale paths read that state: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/lender.ts#lienSaleGuard`.
- Caller grade/price keys are ignored at the boundary: `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`.
