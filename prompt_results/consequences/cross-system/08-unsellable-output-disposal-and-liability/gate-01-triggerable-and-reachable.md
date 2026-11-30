# Gate 01 — Triggerable and reachable

Gate 1 requires that a public tool, Night tick or disposal choice can create each condemned, contaminated, spoiled, unsafe or dead-stock state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Disposal, donation, insurance and processing tools plus Night tick reach each condemned state | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration | Provider-visible tools expose disposal, donation and claim actions | `src/farmbench/tools/registry/community.ts#deriveDonationTransferId` |
| Handler | Waste, predation, community, processing and insurance handlers stamp the outcome | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` |
| Engine mutation | Grade, hold, carcass, duty, spill, policy and inventory state mutate | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Scheduler/Night | Night tick accrues duty, liability, spill and uncovered obligations | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` |
| Persisted state | Unsound grades, holds, claim keys, standing and liabilities persist | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` |
| Observation | Status and alerts disclose cause, ids, deadline and disposal action | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery | Render, compost, bury, test, remove and comply actions are registered | `src/farmbench/engine/predation.ts#chooseDisposalMethod` |
| Buyer gate | Consumption, sale, processing and insurance gates read the same truth | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV | Fines, costs, indemnity and NAV settle once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified
