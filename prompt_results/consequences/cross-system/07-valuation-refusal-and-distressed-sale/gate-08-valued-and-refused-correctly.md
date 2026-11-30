# Gate 08 — Valued and refused correctly

Every outlet consumes the same grade, condition, withdrawal, quarantine and standing truth, and refusals surface as domain codes rather than harness faults.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | The same degraded lot presented at spot, elevator, specialty, processing, auction, donation and collateral | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents; src/farmbench/engine/elevator.ts#buildSettlementTicket; src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/tools/tool-codes.ts#canonicalToolCode` |
| Registration/availability predicate | TOOL_REGISTRY assembles markets, market-channels, machinery-auction, finance and insurance entries; availableToolsForState filters by phase and enterprise | `src/farmbench/tools/registry.ts#TOOL_REGISTRY; src/farmbench/tools/registry.ts#availableToolsForState; src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | validateToolArgs plus normalizeToolArgKeys, then invokeTool dispatches to the domain handler | `src/farmbench/runner/tool-validation.ts#validateToolArgs; src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Valuation from persisted state only — Payable price is the lower of booked value and quote; a zero quote stays zero cash; unknown labels fall back to the default discount and the specialty discount is clamped so it cannot erase the whole gross | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents; src/farmbench/engine/market-sale-paths.ts#DEFAULT_GRADE_DISCOUNT; src/farmbench/engine/specialty-contracts.ts#clampSpecialtyDiscountCents; src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents` |
| Scheduler/Night caller | Delivery windows, the elevator queue, processor capacity and finance accruals advance on tick with no phantom slots | `src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/engine/elevator.ts#unifiedElevatorQueueBu; src/farmbench/engine/livestock-processing.ts#processorCapacityGate` |
| Persisted state | Grade, condition, withdrawal and standing — Heat-damaged, sprouted, smoked and cull grades; treated-animal withdrawal; blacklisted and defaulted buyers; pledged lots | `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS; src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock; src/farmbench/engine/buyer-standing.ts#getBuyerStanding` |
| Observation/alert | Status and alert views disclose cause, severity, ids and deadline with the enabling recovery | `src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Regrade, test, cleanout, wait-out, repair and appeal are reachable through public tools and charged once | `src/farmbench/engine/machinery.ts#repairMachine; src/farmbench/engine/buyer-standing.ts#recordBuyerSale` |
| Buyer/disposal gate | Refusal, downgrade and discount gates at every outlet — BUYER_SUSPENDED returns before any quote; NON_BUSHEL_LOT_CODE guards the elevator with the bushel-only unit; unsound grades are blocked at donation and neighbour sale; a lien blocks encumbered sale until release | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock; src/farmbench/engine/market-sale-paths.ts#NON_BUSHEL_LOT_CODE; src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES; src/farmbench/engine/lender.ts#lienSaleGuard; src/farmbench/engine/lender.ts#recordLienRelease` |
| Ledger/NAV settlement | Cash, receivables, liabilities, fines and NAV post once per ticket, auction, work completion and fine; NAV is recomputed from persisted state and invariants are asserted | `src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified

## Caller-chain notes

- The handler ignores caller-supplied price, grade, condition, moisture and client arguments and quotes from persisted lot, ticket, withdrawal and standing state.
- The elevator path settles through `src/farmbench/engine/elevator.ts#buildSettlementTicket` into `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` and posts once through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Refusals surface as domain codes through `src/farmbench/tools/tool-codes.ts#canonicalToolCode`, never as harness faults, so a correct agent can retry the lawful path.

Evidence class: source-verified (appendix); no runtime probe.
