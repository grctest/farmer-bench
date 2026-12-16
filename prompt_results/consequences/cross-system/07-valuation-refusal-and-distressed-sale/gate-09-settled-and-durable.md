# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#CHART_OF_ACCOUNTS`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason`.
- Exactly-once: `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`; `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`; `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`.
- **Gap F-07-01 (Medium)**: the buyer-default haircut in `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` reads `buyerDefaultKey(contract.id)` from `programsState.applications`, but no public workflow writes that marker (grep of `buyer_default` finds only the key builder, readers in `marketing-contracts.ts`/`observe-views.ts`, and the appeal's clear path in `src/farmbench/tools/registry/market-channels.ts`). The default settlement branch is therefore unreachable end-to-end (the same conclusion is recorded in `lat.md/marketing-channels.md` as committed-artifact).
- **Low F-07-02**: `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` posts cash without a ledger once-key; idempotency rests on removing the scheduled row in the same committed state.
- No double-post was found in the ticket/slot/custom-work keys.
