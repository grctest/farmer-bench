# Gate 05 — Persistent

Grade and hold stamps, withdrawal windows, default markers, buyer standing, liens and receivables survive their documented ticks, phases and crop-year rollovers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year rollover with grade stamps, holds, default markers, liens and receivables on the books | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents; src/farmbench/engine/buyer-standing.ts#buyerStandingBlock; src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Registration/availability predicate | TOOL_REGISTRY assembles markets, market-channels, machinery-auction, finance and insurance entries; availableToolsForState filters by phase and enterprise | `src/farmbench/tools/registry.ts#TOOL_REGISTRY; src/farmbench/tools/registry.ts#availableToolsForState; src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | validateToolArgs plus normalizeToolArgKeys, then invokeTool dispatches to the domain handler | `src/farmbench/runner/tool-validation.ts#validateToolArgs; src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Engine mutation — Grade, moisture, standing, withdrawal and encumbrance mutations are applied to persisted state | `src/farmbench/engine/elevator.ts#assertLotSaleable; src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` |
| Scheduler/Night caller | Delivery windows, the elevator queue, processor capacity and finance accruals advance on tick with no phantom slots | `src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/engine/elevator.ts#unifiedElevatorQueueBu; src/farmbench/engine/livestock-processing.ts#processorCapacityGate` |
| Persisted state | Stamps across the year boundary — Grade, hold, withdrawal, standstill, buyer standing, lien, receivable and ticket stamps are retained; food-safety and standing blocks re-read them | `src/farmbench/engine/food-safety.ts#herdWithdrawalActive; src/farmbench/engine/food-safety.ts#traceabilityComplete; src/farmbench/engine/buyer-standing.ts#getBuyerStanding` |
| Observation/alert | Status and alert views disclose cause, severity, ids and deadline with the enabling recovery | `src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Regrade, test, cleanout, wait-out, repair and appeal are reachable through public tools and charged once | `src/farmbench/engine/machinery.ts#repairMachine; src/farmbench/engine/buyer-standing.ts#recordBuyerSale` |
| Buyer/disposal gate | Buyer and disposal gates — Standing, unit, safety and lien gates are checked before any quote or settlement | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock; src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Cash, receivables, liabilities, fines and NAV post once per ticket, auction, work completion and fine; NAV is recomputed from persisted state and invariants are asserted | `src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified

## Caller-chain notes

- The handler ignores caller-supplied price, grade, condition, moisture and client arguments and quotes from persisted lot, ticket, withdrawal and standing state.
- The elevator path settles through `src/farmbench/engine/elevator.ts#buildSettlementTicket` into `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` and posts once through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Refusals surface as domain codes through `src/farmbench/tools/tool-codes.ts#canonicalToolCode`, never as harness faults, so a correct agent can retry the lawful path.

Evidence class: source-verified (appendix); no runtime probe.
