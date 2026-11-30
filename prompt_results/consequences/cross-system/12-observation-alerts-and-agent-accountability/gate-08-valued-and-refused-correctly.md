# Gate 08 — Valued and refused correctly

Sale and disposal gates use persisted truth regardless of whether a warning was shown or ignored; no alert suppresses reality and no flag clears a gate.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale and disposal tools settle from persisted grade/condition | `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/logistics.ts` |
| Registration/availability predicate | Withdrawal, residue, and apiary flags block independently of warnings | `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Handler | Refusal codes distinguish retryable domain refusals from faults | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `src/farmbench/tools/tool-codes.ts#isDomainRejectionCode`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode`, `src/farmbench/tools/tool-codes.ts#requireToolResultCode` |
| Engine mutation | Ignored warnings still mature into the same persisted damage | `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Scheduler/Night caller | No scheduler path clears a gate because a warning was missed or seen | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` |
| Persisted state | Grade, hold, and withdrawal stamps persist to the sale tick either way | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` |
| Observation/alert | Warned-and-acted versus ignored paths differ only in warning and paid recovery | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe.ts#observationDelta` |
| Recovery action | Acting in time changes state once and reduces loss without minting value | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Refusal, downgrade, and distressed pricing apply with or without prior warning | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/predation.ts#chooseDisposalMethod` |
| Ledger/NAV settlement | Both paths settle the same persisted truth exactly once | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: source-verified
