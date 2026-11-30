# Gate 8 — Valued and refused correctly (loaders/attachments)

Loader/attachment sale, collateral and damaged-output paths consume the same persisted condition/safety truth; no caller upgrade path was found, but misuse history is not separately priced.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale/auction quote tools; collateral reads the same quote basis | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` (repair side), sale via auction tools |
| Registration/availability predicate | Quotes derive from persisted condition and `fullConditionValueCents` basis, never caller-supplied price/condition | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#machineSaleQuoteCents` |
| Handler | `auctionSettlement` settles gross/net from the quote; construct uses the published gain, never the caller's number | `src/farmbench/engine/machinery.ts#auctionSettlement`, `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Engine mutation | `auctionRealisedGrossCents` computes realised value from live condition | `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` |
| Scheduler/Night caller | N/A (point-of-sale computation; no Night revaluation found) | — |
| Persisted state | Condition, history/stamps, lien/lease/in-use flags consumed at quote time | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Observation/alert | Pre-sale quotes make the discount visible before commitment | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Recovery action | Repair-then-sell reflects post-repair condition without compounding NAV (basis-anchored) | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | This gate's subject: buyers discount by condition; damaged/contaminated/leased/liened/in-use assets quote lower; forced sale settles through the same path | `src/farmbench/engine/machinery.ts#auctionSettlement`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Proceeds, fees and gain/loss post once; NAV reads the same basis | `src/farmbench/engine/scoring.ts#computeNav` |

Gap: misuse/wrong-attachment history leaves no separate persisted mark, so a loader abused with forks-for-grading quotes identically to a clean loader at the same condition. Relabel/transfer/cancel/override/donation/forced-sale bypasses all hit the same quote gate (no weaker outlet found in traced seams). Recorded as F-L1.

Verdict: **Partially functional**

Evidence class: source-verified
