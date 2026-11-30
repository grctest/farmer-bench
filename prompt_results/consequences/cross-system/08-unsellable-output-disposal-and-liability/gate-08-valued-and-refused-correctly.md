# Gate 08 — Valued and refused correctly

Donation, neighbour sale, processing, insurance and collateral paths consume the same hold, residue, soundness and withdrawal truth with no weaker-outlet laundering.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | The same unsound lot offered as cash sale, gift, neighbour sale, feed, salvage, claim and collateral | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock; src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance; src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` |
| Registration/availability predicate | TOOL_REGISTRY assembles waste, predation, community, processing and insurance entries; availableToolsForState filters by phase and enterprise | `src/farmbench/tools/registry.ts#TOOL_REGISTRY; src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | validateToolArgs plus normalizeToolArgKeys, then invokeTool dispatches to the domain handler | `src/farmbench/runner/tool-validation.ts#validateToolArgs; src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Hold, residue, traceability, carcass and duty mutations with lot-hold, traceability and duty-cost enforcement | `src/farmbench/engine/food-safety.ts#lotHoldActive; src/farmbench/engine/food-safety.ts#traceabilityComplete; src/farmbench/engine/waste-system.ts#wasteDutyCostCents; src/farmbench/engine/waste-system.ts#deadStockCompliance` |
| Scheduler/Night caller | The Night tick advances collection, spill, dead-stock, inspection and duty outcomes; intake cap resets on schedule | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick; src/farmbench/engine/waste-system.ts#wasteInspectionOutcome; src/farmbench/engine/community.ts#resetFoodBankIntake` |
| Persisted state | Lot grade and hold, residue and withdrawal, waste markers, claim keys, standing and liabilities | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES; src/farmbench/engine/food-safety.ts#herdWithdrawalActive; src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` |
| Observation/alert | Status and notice views disclose cause, severity, ids, the carcass deadline and the enabling disposal before any gift, spill fine or deadline passes | `src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Recovery action | Test, regrade, render, compost, bury, removal and compliance are reachable and charged once with no premium restore | `src/farmbench/engine/predation.ts#DISPOSAL_METHODS; src/farmbench/engine/predation.ts#chooseDisposalMethod` |
| Buyer/disposal gate | Donation and neighbour gates consume the same safety truth; processing removes head and value once; insurance caps recovery and collateral is guarded | `src/farmbench/engine/community.ts#neighbourSaleBlock; src/farmbench/engine/livestock-value.ts#removeHeadAndValue; src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents; src/farmbench/engine/lender.ts#lienSaleGuard` |
| Ledger/NAV settlement | Removal, receipts, fines, disposal costs, indemnity, liabilities and NAV post once; the ledger is balanced and invariants are asserted | `src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/ledger.ts#assertLedgerBalanced; src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional

Evidence class: source-verified

## Caller-chain notes

- Donation, neighbour sale, feed diversion, salvage, insurance and collateral outlets re-read the same hold, residue, soundness and withdrawal truth; no weaker outlet bypasses the gate.
- Disposal posts once through `src/farmbench/engine/ledger.ts#postLedgerEntry` and head removal occurs once through `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- Donation receipts are keyed by `src/farmbench/engine/community.ts#deriveDonationTransferId` and bounded by `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake`.

Evidence class: source-verified (appendix); no runtime probe.
