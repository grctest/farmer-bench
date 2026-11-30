# Gate 01 — Triggerable and reachable

A public sale, delivery, processing, auction, custom-work or Night path can create each degraded or encumbered condition addressed by buyer-side valuation and refusal.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | sell_spot, settle_elevator, specialty delivery, auction, processor delivery and custom-work completion actions with catalog schemas | `src/farmbench/tools/registry/markets.ts#marketsToolEntries; src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries; src/farmbench/tools/registry/finance.ts#financeToolEntries` |
| Registration/availability predicate | TOOL_REGISTRY assembles markets, market-channels, machinery-auction, finance and insurance entries; availableToolsForState filters by phase and enterprise | `src/farmbench/tools/registry.ts#TOOL_REGISTRY; src/farmbench/tools/registry.ts#availableToolsForState; src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | validateToolArgs plus normalizeToolArgKeys, then invokeTool dispatches to the domain handler | `src/farmbench/runner/tool-validation.ts#validateToolArgs; src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Condition creation — Moisture disposition, grade discounts, the contamination downgrade and withdrawal blocks create the degraded state | `src/farmbench/engine/elevator.ts#severeMoistureDisposition; src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents; src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade; src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Scheduler/Night caller | Delivery windows, the elevator queue, processor capacity and finance accruals advance on tick with no phantom slots | `src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/engine/elevator.ts#unifiedElevatorQueueBu; src/farmbench/engine/livestock-processing.ts#processorCapacityGate` |
| Persisted state | Persisted state — Lot grade and condition, moisture, ticket, withdrawal, standing, contract, lien and NAV inputs | `src/farmbench/engine/elevator.ts#settlementTicketForLot; src/farmbench/engine/buyer-standing.ts#getBuyerStanding` |
| Observation/alert | Status and alert views disclose cause, severity, ids and deadline with the enabling recovery | `src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Regrade, test, cleanout, wait-out, repair and appeal are reachable through public tools and charged once | `src/farmbench/engine/machinery.ts#repairMachine; src/farmbench/engine/buyer-standing.ts#recordBuyerSale` |
| Buyer/disposal gate | Buyer and outlet gates registered — buyerStandingBlock, bushelOnlyLotBlock, lotConsumptionBlock and lienSaleGuard are checked before quotes | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock; src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock; src/farmbench/engine/food-safety.ts#lotConsumptionBlock; src/farmbench/engine/lender.ts#lienSaleGuard` |
| Ledger/NAV settlement | Cash, receivables, liabilities, fines and NAV post once per ticket, auction, work completion and fine; NAV is recomputed from persisted state and invariants are asserted | `src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified

## Caller-chain notes

- The handler ignores caller-supplied price, grade, condition, moisture and client arguments and quotes from persisted lot, ticket, withdrawal and standing state.
- The elevator path settles through `src/farmbench/engine/elevator.ts#buildSettlementTicket` into `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` and posts once through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Refusals surface as domain codes through `src/farmbench/tools/tool-codes.ts#canonicalToolCode`, never as harness faults, so a correct agent can retry the lawful path.

Evidence class: source-verified (appendix); no runtime probe.
